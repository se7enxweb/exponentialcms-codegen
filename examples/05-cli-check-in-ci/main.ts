// --check in CI, and the exit codes of the command.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runCli } from '../_mock/cli.js';
import { CONTENT_CLASSES, show } from '../_mock/site.js';

const dir = fileURLToPath(new URL('./out/', import.meta.url));
await mkdir(dir, { recursive: true });
const input = `${dir}classes.json`;
const out = `${dir}exponential.ts`;
await writeFile(input, JSON.stringify(CONTENT_CLASSES));

// write once
assert.equal((await runCli(['--input', input, '--out', out])).code, 0);
// in CI: the file is current: exit 0
assert.equal((await runCli(['--input', input, '--out', out, '--check'])).code, 0);

// a class changed on the server: exit 1, and the file is not touched
const changed = structuredClone(CONTENT_CLASSES);
changed.data.siteaccess.schemaHash = '0000aaaabbbb';
changed.data.contentClasses[0]?.fields.push({ identifier: 'priority', fieldName: 'priority', name: 'Priority', description: '', datatype: 'ezinteger', graphqlType: 'Int', mapped: true, required: false, translatable: false, searchable: false, options: [] });
await writeFile(input, JSON.stringify(changed));
const stale = await runCli(['--input', input, '--out', out, '--check']);
show(stale.stderr.trim());
assert.equal(stale.code, 1);
assert.match(stale.stderr, /exponential\.ts is not current \(schema 0000aaaabbbb\); run exponential-codegen again/);

// usage errors: exit 2
assert.equal((await runCli(['--check', '--input', input])).code, 2, '--check needs --out');
const none = await runCli([]);
assert.equal(none.code, 2);
assert.match(none.stdout, /^Usage: exponential-codegen/);
assert.equal((await runCli(['--help'])).code, 0);
const unknown = await runCli(['--input', input, '--bogus']);
assert.equal(unknown.code, 2);
assert.match(unknown.stderr, /^exponential-codegen: /);
