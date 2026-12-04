// The command line against a site: --url, --siteaccess, --api-key-env, --out.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runCli } from '../_mock/cli.js';
import { show, startMockServer } from '../_mock/site.js';

const site = await startMockServer();
const out = fileURLToPath(new URL('./out/src/exponential.ts', import.meta.url));
try {
  // exponential-codegen --url <site> --siteaccess site --api-key-env MY_KEY --out src/exponential.ts
  const run = await runCli(['--url', site.url, '--siteaccess', 'site', '--api-key-env', 'MY_KEY', '--out', out], { MY_KEY: 'expk_1_example' });
  show(run.stderr.trim());
  assert.equal(run.code, 0);
  assert.match(run.stderr, /^wrote .*exponential\.ts: 3 classes, schema 50c68965a5da/);
  const code = await readFile(out, 'utf8');
  assert.match(code, /export const SCHEMA_HASH = "50c68965a5da";/);
  assert.match(code, /export const LANGUAGES = \["eng-US","ger-DE"\] as const;/);
  assert.equal(site.requests[0]?.url, '/api/graphql');
  assert.equal(site.requests[0]?.headers['x-siteaccess'], 'site');
  assert.equal(site.requests[0]?.headers['authorization'], 'Bearer expk_1_example');

  // the default variable is EXPONENTIAL_API_KEY; without any key the site refuses to show its schema
  const anonymous = await runCli(['--url', site.url, '--out', out], { EXPONENTIAL_API_KEY: undefined });
  assert.equal(anonymous.code, 2);
  assert.match(anonymous.stderr, /INTROSPECTION_DISABLED.*sign in with an API key that has graphql:read/);
} finally {
  await site.close();
}
