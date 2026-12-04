// Regenerate only when the schema hash changed: compare the hash in the generated file with the site's.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fetchDescription, generate } from '@exponentialcms/codegen';
import { CONTENT_CLASSES, mockFetch, show } from '../_mock/site.js';

const out = fileURLToPath(new URL('./out/exponential.ts', import.meta.url));
await mkdir(fileURLToPath(new URL('./out/', import.meta.url)), { recursive: true });

/** The hash a generated file was made from, or undefined. */
async function generatedHash(path: string): Promise<string | undefined> {
  const text = await readFile(path, 'utf8').catch(() => '');
  return /export const SCHEMA_HASH = "([0-9a-f]*)";/.exec(text)?.[1];
}

/** Asks the site for its current hash only: a tiny query, no introspection needed. */
async function siteHash(fetchImpl: typeof site.fetch): Promise<string> {
  const response = await fetchImpl('https://www.example.com/api/graphql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: '{ siteaccess { schemaHash } }' }) });
  const answer = (await response.json()) as { data: { siteaccess: { schemaHash: string } } };
  return answer.data.siteaccess.schemaHash;
}

async function regenerateIfChanged(fetchImpl: typeof site.fetch): Promise<boolean> {
  if ((await generatedHash(out)) === (await siteHash(fetchImpl))) return false;
  const description = await fetchDescription({ url: 'https://www.example.com', apiKey: 'expk_1_example', fetch: fetchImpl });
  await writeFile(out, generate(description));
  return true;
}

let site = mockFetch({ requireKey: false });
assert.equal(await regenerateIfChanged(site.fetch), true, 'first run writes');
assert.equal(await regenerateIfChanged(site.fetch), false, 'same hash: nothing to do');

// an administrator adds a field: the site's hash changes
const changed = structuredClone(CONTENT_CLASSES);
changed.data.siteaccess.schemaHash = '19deb36636de';
site = mockFetch({ requireKey: false, answer: changed });
assert.equal(await regenerateIfChanged(site.fetch), true, 'new hash: regenerated');
assert.equal(await generatedHash(out), '19deb36636de');
show('regenerated for schema', await generatedHash(out));
