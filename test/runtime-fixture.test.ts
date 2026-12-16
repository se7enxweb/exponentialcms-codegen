// The runtime cases (test/runtime/cases.mjs) import a committed generated module and its compiled JavaScript. These
// tests keep that fixture reproducible: it must be exactly what the generator in src/ writes today, and the
// JavaScript exactly its compilation. On a failure: npm run build && node scripts/runtime-fixture.mjs, then commit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { generate, normalizeDescription, type GenerateOptions } from '../src/index.js';

const root = new URL('../../', import.meta.url);
const read = (path: string): Promise<string> => readFile(new URL(path, root), 'utf8');

interface FixtureModule {
  answer: unknown;
  source: string;
  options: GenerateOptions;
  expected: string;
}

test('the runtime fixture is what the generator writes from test/fixtures/content-classes.json', async () => {
  const fixture = (await import(new URL('test/runtime/fixtures/description.mjs', root).href)) as FixtureModule;
  assert.deepEqual(fixture.answer, JSON.parse(await read('test/fixtures/content-classes.json')), 'description.mjs holds another answer');
  const description = normalizeDescription(fixture.answer);
  description.source = fixture.source;
  const fresh = generate(description, fixture.options);
  assert.equal(await read('test/runtime/fixtures/exponential.ts'), fresh, 'exponential.ts is stale');
  assert.equal(fixture.expected, fresh, 'description.mjs expects another module');
});

test('the runtime fixture\'s JavaScript is the compilation of its generated module', async () => {
  const source = await read('test/runtime/fixtures/exponential.ts');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  assert.equal(await read('test/runtime/fixtures/exponential.js'), compiled, 'exponential.js is stale');
});
