import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ts from 'typescript';
import { componentTypeName, generateFromOpenApi, generateFromSdl, parseSdl, schemaType, type OpenApiDocument } from '../src/index.js';

const text = (name: string): Promise<string> => readFile(new URL(`../../test/fixtures/${name}`, import.meta.url), 'utf8');

/** The type errors of generated modules and a file using them, checked together in strict mode. */
async function typeErrors(files: Record<string, string>): Promise<string[]> {
  const dir = await mkdtemp(join(tmpdir(), 'exp-codegen-'));
  // an ES module project, as Vite and Astro make
  await writeFile(join(dir, 'package.json'), '{"type":"module"}');
  const names: string[] = [];
  for (const [name, code] of Object.entries(files)) {
    await writeFile(join(dir, name), code);
    names.push(join(dir, name));
  }
  const program = ts.createProgram(names, {
    strict: true, erasableSyntaxOnly: true, verbatimModuleSyntax: true, noUncheckedIndexedAccess: true, exactOptionalPropertyTypes: true, noUnusedLocals: true, noUnusedParameters: true,
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'], noEmit: true, types: [],
  });
  return ts.getPreEmitDiagnostics(program).map((d) => `${d.file?.fileName ?? ''}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`);
}

test('JSON Schemas of OpenAPI 3.1 become TypeScript types', () => {
  assert.equal(schemaType({ type: ['string', 'null'] }), 'string | null');
  assert.equal(schemaType({ type: 'array', items: { $ref: '#/components/schemas/Image' } }), 'Image[]');
  assert.equal(schemaType({ oneOf: [{ $ref: '#/components/schemas/RichText' }, { type: 'null' }] }), 'RichText | null');
  assert.equal(schemaType({ type: 'string', enum: ['article'] }), '"article"');
  assert.equal(schemaType({ type: ['string', 'null'], enum: ['internal', 'external', null] }), '"internal" | "external" | null');
  assert.equal(schemaType({ type: 'object', additionalProperties: true }), 'Record<string, unknown>');
  assert.equal(schemaType({ type: 'array', items: { type: ['string', 'null'] } }), '(string | null)[]');
  assert.equal(componentTypeName('Record'), 'Record_', 'a global name is not shadowed');
  assert.throws(() => schemaType({ $ref: 'https://elsewhere/x.json' }), TypeError);
});

test('the OpenAPI document gives a type per class, the union, the class map and a typed client that type-checks', async () => {
  const document = JSON.parse(await text('openapi.json')) as OpenApiDocument;
  const code = generateFromOpenApi(document, { source: 'openapi.json' });
  assert.match(code, /export const SCHEMA_HASH = "[0-9a-f]{12}";/);
  assert.match(code, /export interface Article \{/);
  assert.match(code, /classIdentifier: "article";/);
  assert.match(code, /export interface ArticleFields \{/);
  assert.match(code, /intro: RichText \| null;/);
  assert.match(code, /kind: SelectionOption\[\];/);
  assert.match(code, /related: ContentReference\[\];/);
  assert.match(code, /export interface ImageContent \{/, 'the class image does not clash with the value type Image');
  assert.match(code, /export type Content = /);
  assert.match(code, /"blog-post": BlogPost;/);
  assert.match(code, /listArticleItems: \(params\?: /);
  assert.match(code, /getContent: \(params: \{ contentId: number;/);
  const use = `import { createContentApi, isClass, ExponentialApiError, type Content, type ArticlePage } from './exponential.js';
const api = createContentApi({ baseUrl: 'https://www.example.com', imageAliases: ['original'] });
export async function run(): Promise<string[]> {
  const page = await api.listChildren({ locationId: 2, limit: 5, sort: 'PUBLISHED', order: 'DESC' });
  const titles: string[] = [];
  for (const item of page.items) {
    const content: Content = item;
    if (isClass(content, 'article')) titles.push(content.fields.title ?? '');
  }
  const articles: ArticlePage = await api.listArticleItems({ limit: 3 });
  try { await api.resolvePath({ path: '/' }); } catch (e) { if (e instanceof ExponentialApiError) titles.push(String(e.status)); }
  return titles.concat(articles.items.map((a) => a.fields.title ?? a.name));
}
`;
  assert.deepEqual(await typeErrors({ 'exponential.ts': code, 'use.ts': use }), []);
  const wrong = use.replace("sort: 'PUBLISHED'", "sort: 'NOPE'");
  assert.notDeepEqual(await typeErrors({ 'exponential.ts': code, 'use.ts': wrong }), [], 'a sort the API does not know does not compile');
});

test('the typed client calls the API with the parameters, the key and the drift check', async () => {
  const document = JSON.parse(await text('openapi.json')) as OpenApiDocument;
  const code = generateFromOpenApi(document, { source: 'openapi.json' });
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const dir = await mkdtemp(join(tmpdir(), 'exp-codegen-run-'));
  await writeFile(join(dir, 'exponential.mjs'), js);
  const module = (await import(join(dir, 'exponential.mjs'))) as {
    createContentApi: (o: unknown) => Record<string, (p?: unknown) => Promise<unknown>>;
    ExponentialApiError: new (...a: unknown[]) => Error;
    SCHEMA_HASH: string;
  };
  const calls: { url: string; headers: Record<string, string> }[] = [];
  let drift = '';
  const api = module.createContentApi({
    baseUrl: 'https://www.example.com/', apiKey: 'expk_test', imageAliases: ['large'],
    onSchemaDrift: (served: string) => { drift = served; },
    fetch: async (url: string, init: RequestInit) => {
      calls.push({ url, headers: init.headers as Record<string, string> });
      if (url.includes('/content/9')) {
        return new Response('{"type":"urn:exponential:problem:not_found","title":"Not found","status":404,"code":"not_found","detail":"gone"}', { status: 404 });
      }
      return new Response('{"items":[],"total":0}', { status: 200, headers: { 'X-Exponential-Schema': 'ffffffffffff' } });
    },
  });
  await api['listChildren']?.({ locationId: 2, limit: 5, class: 'article,folder' });
  assert.equal(calls[0]?.url, 'https://www.example.com/api/content/v1/locations/2/children?limit=5&class=article%2Cfolder&imageAliases=large');
  assert.equal(calls[0]?.headers['Authorization'], 'Bearer expk_test');
  assert.equal(drift, 'ffffffffffff');
  await assert.rejects(api['getContent']?.({ contentId: 9 }) as Promise<unknown>, (e: Error & { status?: number }) => e.status === 404 && e.message === 'gone');
  await assert.rejects(api['getContent']?.({}) as Promise<unknown>, /contentId is required/);
});

test('the core document gives the value types only', async () => {
  const core = JSON.parse(await readFile(new URL('../../test/fixtures/openapi.json', import.meta.url), 'utf8')) as OpenApiDocument;
  const code = generateFromOpenApi(core, { typesOnly: true });
  assert.doesNotMatch(code, /createContentApi/);
  assert.match(code, /export interface Image \{/);
  assert.deepEqual(await typeErrors({ 'core.ts': code }), []);
  assert.throws(() => generateFromOpenApi({ swagger: '2.0' } as unknown as OpenApiDocument), TypeError);
});

test('the SDL is read without a GraphQL library', async () => {
  const types = parseSdl(await text('schema.graphql'));
  assert.equal(types.get('Content')?.kind, 'interface');
  assert.ok(types.get('article')?.interfaces.includes('Content'));
  assert.equal(types.get('SortOrder')?.kind, 'enum');
  assert.deepEqual(types.get('SortOrder')?.values, ['ASC', 'DESC']);
  const tiny = parseSdl('"""Doc"""\ndirective @x(a: Int = 1) on FIELD_DEFINITION | OBJECT\nschema { query: Q }\ntype Q { a(b: [Int!]! = [1, 2], c: String): [String]! @deprecated(reason: "x") }\nunion U = A | B\nenum E { ONE TWO }');
  assert.deepEqual(tiny.get('Q')?.fields[0], { name: 'a', type: '[String]!', args: [{ name: 'b', type: '[Int!]!', hasDefault: true }, { name: 'c', type: 'String', hasDefault: false }] });
  assert.deepEqual(tiny.get('U')?.members, ['A', 'B']);
  assert.deepEqual(tiny.get('E')?.values, ['ONE', 'TWO']);
});

test('the SDL gives typed documents per class that type-check against TypedDocument of the client', async () => {
  const hash = (await text('schema.graphql.sha')).trim();
  const code = generateFromSdl(await text('schema.graphql'), { schemaHash: hash, source: 'schema.graphql' });
  assert.match(code, new RegExp(`GRAPHQL_SCHEMA_HASH = "${hash}"`));
  assert.match(code, /export const articleByNode = "query articleByNode\(\$id: Int!/);
  assert.match(code, /export const articleFragment = "fragment articleFields on article \{/);
  assert.match(code, /related: ContentRef\[\];/);
  const use = `import { articleByNode, isType, type TypedDocument, type article } from './graphql.js';
type ClientDocument<D, V> = string & { readonly __exponentialData?: D; readonly __exponentialVariables?: V };
declare function request<D, V>(doc: ClientDocument<D, V>, variables: V): Promise<D>;
export async function run(): Promise<string | null> {
  const data = await request(articleByNode, { id: 59 });
  const node = data.node;
  if (node && isType(node, 'article')) { const a: article = node; return a.title; }
  const d: TypedDocument<unknown, { id: number }> = articleByNode;
  return d.length > 0 ? null : null;
}
`;
  assert.deepEqual(await typeErrors({ 'graphql.ts': code, 'use.ts': use }), []);
  assert.throws(() => generateFromSdl('type Query { a: Int }'), TypeError);
});

test('the fixture documents the generator reads are valid OpenAPI 3.1 (as the server writes them)', async () => {
  const { Validator } = await import('@seriousme/openapi-schema-validator');
  const validator = new Validator();
  const result = await validator.validate(JSON.parse(await text('openapi.json')) as Parameters<InstanceType<typeof Validator>['validate']>[0]);
  assert.equal(result.valid, true, JSON.stringify(result.errors));
  assert.equal(validator.version, '3.1');
});
