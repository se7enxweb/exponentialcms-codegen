#!/usr/bin/env node
/**
 * exponential-codegen: writes TypeScript from the contract an Exponential siteaccess serves.
 *
 *   exponential-codegen --openapi https://www.example.com/api/openapi.json --out src/exponential.ts
 *   exponential-codegen --sdl https://www.example.com/api/graphql/schema.graphql --out src/exponential-graphql.ts
 *   exponential-codegen --url https://www.example.com --siteaccess site --api-key-env EXPONENTIAL_API_KEY --out src/exponential.ts
 *   exponential-codegen --input summary.json --out src/exponential.ts      # exp:graphql:schema --format=summary
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { fetchDescription } from './fetch.js';
import { generate, normalizeDescription, type SchemaDescription } from './generate.js';
import { generateFromOpenApi, generateSplitBySet, type OpenApiDocument } from './openapi.js';
import { generateFromSdl } from './sdl.js';

const usage = `Usage: exponential-codegen (--openapi <url|file> | --sdl <url|file> | --url <site> | --input <file.json>) [options]

  --openapi <url|file>     the OpenAPI document (/api/openapi.json, or exp:api:openapi:export): types and a typed REST client
  --sdl <url|file>         the GraphQL schema (/api/graphql/schema.graphql, or exp:graphql:schema:export): types and typed queries
  --types-only             with --openapi: only the types, no client
  --split-by-set           with --openapi: --out is a directory; index.ts (everything) and one module per feature
                           set (health.ts, services.ts ...) with a client of that set only
  --url <site>             the site or its /api/graphql end point
  --siteaccess <name>      the siteaccess to read (header X-Siteaccess)
  --api-key-env <name>     the environment variable holding an API key with graphql:read (default EXPONENTIAL_API_KEY)
  --input <file.json>      a contentClasses answer or the output of exp:graphql:schema --format=summary
  --out <file.ts>          where to write (default: stdout)
  --datatypes <module>     the module of the value types (default @exponentialcms/datatypes)
  --check                  exit 1 when --out differs from what would be written (CI)
  --help`;

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      openapi: { type: 'string' },
      sdl: { type: 'string' },
      'types-only': { type: 'boolean', default: false },
      'split-by-set': { type: 'boolean', default: false },
      url: { type: 'string' },
      siteaccess: { type: 'string' },
      'api-key-env': { type: 'string', default: 'EXPONENTIAL_API_KEY' },
      input: { type: 'string' },
      out: { type: 'string' },
      datatypes: { type: 'string' },
      check: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
    strict: true,
  });
  if (values.check && !values.out) {
    process.stderr.write('--check needs --out (the file to compare)\n');
    return 2;
  }
  if (values.help || (!values.url && !values.input && !values.openapi && !values.sdl)) {
    process.stdout.write(`${usage}\n`);
    return values.help ? 0 : 2;
  }
  const apiKeyOf = (): string | undefined => process.env[values['api-key-env'] ?? 'EXPONENTIAL_API_KEY'];
  if (values.openapi || values.sdl) {
    const source = (values.openapi ?? values.sdl) as string;
    const read = await readSource(source, apiKeyOf(), values.siteaccess);
    let code: string;
    let hash: string;
    if (values.openapi) {
      let document: OpenApiDocument;
      try {
        document = JSON.parse(read.text) as OpenApiDocument;
      } catch {
        throw new Error(`${source} is not JSON`);
      }
      hash = String(document.info?.['x-exponential-schema-hash'] ?? 'unknown');
      if (values['split-by-set']) {
        if (!values.out) {
          process.stderr.write('--split-by-set needs --out (a directory)\n');
          return 2;
        }
        const files = generateSplitBySet(document, { source: displaySource(source), typesOnly: values['types-only'] });
        let status = 0;
        for (const [name, text] of Object.entries(files)) {
          status = Math.max(status, await writeOut(text, hash, join(values.out, name), values.check));
        }
        return status;
      }
      code = generateFromOpenApi(document, { source: displaySource(source), typesOnly: values['types-only'] });
    } else {
      hash = read.hash ?? 'unknown';
      code = generateFromSdl(read.text, { ...(read.hash ? { schemaHash: read.hash } : {}), source: displaySource(source) });
    }
    return writeOut(code, hash, values.out, values.check);
  }
  let description: SchemaDescription;
  if (values.input) {
    description = normalizeDescription(JSON.parse(await readFile(values.input, 'utf8')));
    description.source = values.input;
  } else {
    const apiKey = process.env[values['api-key-env'] ?? 'EXPONENTIAL_API_KEY'];
    description = await fetchDescription({
      url: values.url ?? '',
      ...(values.siteaccess ? { siteaccess: values.siteaccess } : {}),
      ...(apiKey ? { apiKey } : {}),
    });
  }
  const code = generate(description, values.datatypes ? { datatypesModule: values.datatypes } : {});
  return writeOut(code, description.schemaHash ?? 'unknown', values.out, values.check, `${description.classes.length} classes, `);
}

/** Reads a URL (with the key as bearer token) or a file; the SDL hash from X-GraphQL-Schema or <file>.sha. */
async function readSource(source: string, apiKey: string | undefined, siteaccess: string | undefined): Promise<{ text: string; hash?: string }> {
  if (/^https?:\/\//.test(source)) {
    const headers: Record<string, string> = { Accept: 'application/json, text/plain' };
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
    if (siteaccess) headers['X-Siteaccess'] = siteaccess;
    const response = await fetch(source, { headers });
    const text = await response.text();
    if (!response.ok) {
      const hint = response.status === 403 ? ' (the contract is readable for signed-in requests: set EXPONENTIAL_API_KEY to a key with read or graphql:read)' : '';
      throw new Error(`${source} answered ${response.status}${hint}`);
    }
    const hash = response.headers.get('X-GraphQL-Schema') ?? undefined;
    return hash ? { text, hash } : { text };
  }
  const text = await readFile(source, 'utf8');
  const sha = await readFile(`${source}.sha`, 'utf8').catch(() => '');
  return sha.trim() ? { text, hash: sha.trim() } : { text };
}

/** The source as the banner names it: a URL without its query. */
function displaySource(source: string): string {
  return source.replace(/[?#].*$/, '');
}

async function writeOut(code: string, hash: string, out: string | undefined, check: boolean | undefined, what = ''): Promise<number> {
  if (!out) {
    process.stdout.write(code);
    return 0;
  }
  if (check) {
    const current = await readFile(out, 'utf8').catch(() => '');
    if (current !== code) {
      process.stderr.write(`${out} is not current (schema ${hash}); run exponential-codegen again\n`);
      return 1;
    }
    return 0;
  }
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, code);
  process.stderr.write(`wrote ${out}: ${what}schema ${hash}\n`);
  return 0;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    process.stderr.write(`exponential-codegen: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 2;
  },
);
