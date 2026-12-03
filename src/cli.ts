#!/usr/bin/env node
/**
 * exponential-codegen: writes TypeScript types for the content classes of an Exponential siteaccess.
 *
 *   exponential-codegen --url https://www.example.com --siteaccess site --api-key-env EXPONENTIAL_API_KEY --out src/exponential.ts
 *   exponential-codegen --input summary.json --out src/exponential.ts      # exp:graphql:schema --format=summary
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { fetchDescription } from './fetch.js';
import { generate, normalizeDescription, type SchemaDescription } from './generate.js';

const usage = `Usage: exponential-codegen (--url <site> | --input <file.json>) [options]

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
  if (values.help || (!values.url && !values.input)) {
    process.stdout.write(`${usage}\n`);
    return values.help ? 0 : 2;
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
  if (!values.out) {
    process.stdout.write(code);
    return 0;
  }
  if (values.check) {
    const current = await readFile(values.out, 'utf8').catch(() => '');
    if (current !== code) {
      process.stderr.write(`${values.out} is not current (schema ${description.schemaHash ?? 'unknown'}); run exponential-codegen again\n`);
      return 1;
    }
    return 0;
  }
  await mkdir(dirname(values.out), { recursive: true });
  await writeFile(values.out, code);
  process.stderr.write(`wrote ${values.out}: ${description.classes.length} classes, schema ${description.schemaHash ?? 'unknown'}\n`);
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
