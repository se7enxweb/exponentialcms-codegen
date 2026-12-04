// The command line from a file, to standard output, with another module for the value types.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runCli } from '../_mock/cli.js';
import { SUMMARY, show } from '../_mock/site.js';

const dir = fileURLToPath(new URL('./out/', import.meta.url));
await mkdir(dir, { recursive: true });
const input = `${dir}summary.json`;
await writeFile(input, JSON.stringify(SUMMARY));

// exponential-codegen --input summary.json --datatypes ./datatypes.js     (no --out: standard output)
const run = await runCli(['--input', input, '--datatypes', './datatypes.js']);
show(run.stdout.split('\n').slice(0, 4).join('\n'));
assert.equal(run.code, 0);
assert.equal(run.stderr, '');
assert.match(run.stdout, /from summary\.json|from .*summary\.json/);
assert.match(run.stdout, /import type \* as Exp from "\.\/datatypes\.js";/);
assert.match(run.stdout, /export interface ng_article extends Exp\.ContentBase/);
