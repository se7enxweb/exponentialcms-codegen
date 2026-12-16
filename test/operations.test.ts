import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ts from 'typescript';
import { generateFromOpenApi, generateSplitBySet, type OpenApiDocument } from '../src/index.js';

/** The content document of the fixtures with two feature sets of operations, as the kernel's catalogue adds them. */
async function documentWithOperations(): Promise<OpenApiDocument> {
  const document = JSON.parse(await readFile(new URL('../../test/fixtures/openapi.json', import.meta.url), 'utf8')) as OpenApiDocument;
  const problem = { $ref: '#/components/responses/NotFound' };
  document.components = document.components ?? {};
  document.components.schemas = {
    ...(document.components.schemas ?? {}),
    HealthReady: { type: 'object', required: ['status', 'checks'], properties: { status: { type: 'string', enum: ['ok', 'down'] }, checks: { type: 'array', items: { type: 'string' } } } },
    MediaItem: { type: 'object', required: ['id', 'title'], properties: { id: { type: 'integer' }, title: { type: 'string' }, note: { type: ['string', 'null'] } } },
  };
  document.paths['/health/ready'] = {
    get: { operationId: 'healthReady', tags: ['health'], summary: 'Ready.', 'x-exponential-operation': 'health.ready',
           responses: { '200': { content: { 'application/json': { schema: { $ref: '#/components/schemas/HealthReady' } } } }, '404': problem } } as never,
  };
  document.paths['/media-library/items/{id}'] = {
    get: { operationId: 'mediaLibraryItemsGet', tags: ['media-library'], summary: 'One item.', 'x-exponential-operation': 'media-library.items.get',
           parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                        { name: 'states', in: 'query', required: false, schema: { type: 'array', items: { type: 'string', enum: ['draft', 'published'] } } }],
           responses: { '200': { content: { 'application/json': { schema: { $ref: '#/components/schemas/MediaItem' } } } } } } as never,
    patch: { operationId: 'mediaLibraryItemsUpdate', tags: ['media-library'], summary: 'Changes an item.', deprecated: true, 'x-exponential-operation': 'media-library.items.update',
             parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
             requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['title'],
               properties: { title: { type: 'string' }, note: { type: ['string', 'null'] }, tags: { type: 'array', items: { type: 'string' } } } } } } },
             responses: { '200': { content: { 'application/json': { schema: { $ref: '#/components/schemas/MediaItem' } } } } } } as never,
  };
  document.paths['/media-library/items'] = {
    post: { operationId: 'mediaLibraryItemsCreate', tags: ['media-library'], summary: 'Makes an item.', 'x-exponential-operation': 'media-library.items.create',
            requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['title'], properties: { title: { type: 'string' } } } } } },
            responses: { '200': { content: { 'application/json': { schema: { $ref: '#/components/schemas/MediaItem' } } } } } } as never,
  };
  return document;
}

/** The type errors of generated modules and a file using them, checked together in strict mode. */
async function typeErrors(files: Record<string, string>): Promise<string[]> {
  const dir = await mkdtemp(join(tmpdir(), 'exp-codegen-ops-'));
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

test('operations of every method become typed methods; a body takes its properties as named parameters', async () => {
  const code = generateFromOpenApi(await documentWithOperations(), { source: 'openapi.json' });
  assert.match(code, /mediaLibraryItemsUpdate: \(params: \{ id: number; title: string; note\?: string \| null; tags\?: string\[\] \}, options\?: CallOptions\): Promise<MediaItem> =>/);
  assert.match(code, /mediaLibraryItemsCreate: \(params: \{ title: string \}/);
  assert.match(code, /PATCH \/media-library\/items\/\{id\} @deprecated/);
  const use = [
    "import { createContentApi } from './exponential.js';",
    "const api = createContentApi({ baseUrl: 'https://www.example.com' });",
    'export const a = api.mediaLibraryItemsUpdate({ id: 1, title: "x", tags: ["a"] });',
    'export const b = api.mediaLibraryItemsGet({ id: 1, states: ["draft"] });',
    'export const c = api.healthReady();',
  ].join('\n');
  assert.deepEqual(await typeErrors({ 'exponential.ts': code, 'use.ts': use }), []);
  const wrong = "import { createContentApi } from './exponential.js';\nexport const x = createContentApi().mediaLibraryItemsCreate({});\n";
  assert.notDeepEqual(await typeErrors({ 'exponential.ts': code, 'use.ts': wrong }), [], 'a required body property is required');
});

test('a write sends its method and a JSON body of only the body properties; a read sends a list comma separated', async () => {
  const code = generateFromOpenApi(await documentWithOperations(), { source: 'openapi.json' });
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const dir = await mkdtemp(join(tmpdir(), 'exp-codegen-ops-run-'));
  await writeFile(join(dir, 'exponential.mjs'), js);
  const module = (await import(join(dir, 'exponential.mjs'))) as { createContentApi: (o: unknown) => Record<string, (p?: unknown) => Promise<unknown>> };
  const calls: { url: string; method: string; body: string | undefined; type: string | undefined }[] = [];
  const api = module.createContentApi({
    baseUrl: 'https://www.example.com',
    fetch: async (url: string, init: RequestInit) => {
      calls.push({ url, method: String(init.method), body: init.body as string | undefined, type: (init.headers as Record<string, string>)['Content-Type'] });
      return new Response('{"id":1,"title":"x"}', { status: 200 });
    },
  });
  await api['mediaLibraryItemsUpdate']?.({ id: 7, title: 'New', note: null });
  assert.deepEqual(calls[0], { url: 'https://www.example.com/api/content/v1/media-library/items/7', method: 'PATCH', body: '{"title":"New","note":null}', type: 'application/json' });
  await api['mediaLibraryItemsGet']?.({ id: 7, states: ['draft', 'published'] });
  assert.equal(calls[1]?.url, 'https://www.example.com/api/content/v1/media-library/items/7?states=draft%2Cpublished');
  assert.equal(calls[1]?.method, 'GET');
  assert.equal(calls[1]?.body, undefined);
});

test('--split-by-set: a module per feature set with a client of its operations only, type-checked with index.ts', async () => {
  const files = generateSplitBySet(await documentWithOperations(), { source: 'openapi.json' });
  assert.deepEqual(Object.keys(files).sort(), ['health.ts', 'index.ts', 'media-library.ts']);
  assert.match(files['media-library.ts'] ?? '', /export function createMediaLibraryApi\(options: ContentApiOptions = \{\}\)/);
  assert.match(files['media-library.ts'] ?? '', /MEDIALIBRARY_OPERATIONS = \["mediaLibraryItemsCreate","mediaLibraryItemsGet","mediaLibraryItemsUpdate"\]/);
  assert.doesNotMatch(files['health.ts'] ?? '', /listChildren/, 'the content API itself is not a set');
  const use = [
    "import { createHealthApi } from './health.js';",
    "import { createMediaLibraryApi } from './media-library.js';",
    'export const a = createHealthApi().healthReady();',
    'export const b = createMediaLibraryApi().mediaLibraryItemsCreate({ title: "x" });',
  ].join('\n');
  const named = Object.fromEntries(Object.entries(files).map(([name, code]) => [name, code]));
  assert.deepEqual(await typeErrors({ ...named, 'use.ts': use }), []);
  const wrong = "import { createHealthApi } from './health.js';\nexport const x = createHealthApi().mediaLibraryItemsCreate({ title: 'x' });\n";
  assert.notDeepEqual(await typeErrors({ ...named, 'use.ts': wrong }), [], 'a set client has only its own operations');
});
