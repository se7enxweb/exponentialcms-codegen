// Writes the fixture of the runtime cases (test/runtime/cases.mjs) from test/fixtures/content-classes.json, with the
// built package (npm run build first):
//
//   test/runtime/fixtures/exponential.ts    the generated module, exactly as `generate()` writes it
//   test/runtime/fixtures/exponential.js    the same module compiled to JavaScript (what the cases import and run)
//   test/runtime/fixtures/description.mjs   the recorded answer and the expected module text, importable in every
//                                           runtime (the cases generate again there and compare)
//
//   node scripts/runtime-fixture.mjs           write them
//   node scripts/runtime-fixture.mjs --check   exit 1 when a committed file differs from a fresh generation
//
// The unit tests (test/runtime-fixture.test.ts) make the same comparison against the source on every npm test.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { runtimeFixtureFiles } from './runtime-fixture-files.mjs';
import { generate, normalizeDescription } from '@exponentialcms/codegen';

const check = process.argv.includes('--check');
const files = runtimeFixtureFiles({ generate, normalizeDescription }, JSON.parse(readFileSync('test/fixtures/content-classes.json', 'utf8')));
let stale = 0;
for (const [path, text] of Object.entries(files)) {
  if (check) {
    if (!existsSync(path) || readFileSync(path, 'utf8') !== text) {
      console.error(`FAIL: ${path} is not what the generator writes; run node scripts/runtime-fixture.mjs and commit it`);
      stale++;
    }
  } else {
    writeFileSync(path, text);
  }
}
if (stale > 0) process.exit(1);
console.log(check ? 'PASS: the runtime fixture is current' : `PASS: wrote ${Object.keys(files).join(', ')}`);
