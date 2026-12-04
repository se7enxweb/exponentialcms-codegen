# Installation

**What this is.** How to add `@exponentialcms/codegen` to a project with each package manager, how to run its command,
and which runtimes it supports. **When to use it.** Setting up a project or a CI job.

Quick example:

```bash
npm install --save-dev @exponentialcms/codegen && npm install @exponentialcms/datatypes
```

## Package managers

| Tool | Install | Run the command |
|---|---|---|
| npm | `npm install --save-dev @exponentialcms/codegen` | `npx exponential-codegen ...` |
| pnpm | `pnpm add -D @exponentialcms/codegen` | `pnpm exec exponential-codegen ...` |
| Yarn | `yarn add -D @exponentialcms/codegen` | `yarn exponential-codegen ...` |
| Bun | `bun add -d @exponentialcms/codegen` | `bunx exponential-codegen ...` |
| Deno | `deno add -D npm:@exponentialcms/codegen` | `deno run -A npm:@exponentialcms/codegen/...` is not set up; use Node for the command, or call `generate()` from a Deno script (below) |

Install `@exponentialcms/datatypes` as a regular dependency: the generated module imports its types. Since it is a
type-only import, a bundler drops it.

The package has **no runtime dependencies**.

### Before the first npm release

Install from the GitHub repository. The package builds itself on install (its `prepare` script runs `npm run build`,
as npm does for every git dependency), so the library and the `exponential-codegen` command work at once:

```bash
npm install -D github:se7enxweb/exponentialcms-codegen
pnpm add -D github:se7enxweb/exponentialcms-codegen
yarn add -D @exponentialcms/codegen@github:se7enxweb/exponentialcms-codegen
bun add -d github:se7enxweb/exponentialcms-codegen
```

Pin a commit for reproducible builds: `github:se7enxweb/exponentialcms-codegen#<commit>`. CI proves it on every push:
`npm run test:install` installs the repository as a git dependency into an empty project and imports it.

## Runtimes

| Runtime | Version | Tested in CI | Notes |
|---|---|---|---|
| Node.js | 20, 22, 24 | yes, every push | the command and the library |
| Bun | current | no | the library uses only `fetch` and plain JavaScript; the command uses `node:util`, `node:fs`, which Bun provides |
| Deno | 2.x | no | the library: `import { generate } from 'npm:@exponentialcms/codegen'` |
| browsers, edge runtimes | | no | the library's `generate()`, `normalizeDescription()` and `typeScriptType()` are pure functions and run anywhere; `fetchDescription()` needs `fetch` and a key, which do not belong in a browser |

"No" means: expected to work because only standard APIs are used, but not run in CI. Report a problem as a bug.

A Deno script without the command:

```ts
import { fetchDescription, generate } from '@exponentialcms/codegen';

const fetched = await fetchDescription({ url: 'https://www.example.com', siteaccess: 'site', apiKey: process.env['EXPONENTIAL_API_KEY'] ?? '' });
// Deno: await Deno.writeTextFile('src/exponential.ts', generate(fetched));
console.log(generate(fetched).length);
```

## Module formats

| Import | Resolves to |
|---|---|
| `import { generate } from '@exponentialcms/codegen'` | `dist/esm/index.js` with types |
| `require('@exponentialcms/codegen')` | `dist/cjs/index.js` with types |
| the command `exponential-codegen` | `dist/esm/cli.js` (ESM, `#!/usr/bin/env node`) |

## The generated module in your project

The module uses `import type * as Exp from "@exponentialcms/datatypes"` and `export ... as const`. It compiles with
TypeScript 5 and `strict`, with any `moduleResolution`. It starts with `/* eslint-disable */`; exclude it from
formatters (Prettier) too, or `--check` will see the formatter's changes as drift.

```text
# .prettierignore
src/exponential.ts
```

## Checking the installation

```bash
npx exponential-codegen --help
```
