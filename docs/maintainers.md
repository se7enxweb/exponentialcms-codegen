# Maintainer guide

**What this is.** How `@exponentialcms/codegen` is built, tested, documented and released: architecture, the build, CI,
how to add a value type, a datatype or a field fact, how to follow the server's schema, and the release checklist.
**When to use it.** Before your first pull request, and before every release.

Quick example, the full local check that CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples && npm pack --dry-run
```

## Architecture

```text
src/
  index.ts      the public API: every export, nothing else
  fetch.ts      DESCRIPTION_QUERY and fetchDescription(): one POST, errors with hints
  generate.ts   the description types, normalizeDescription(), typeScriptType(), generate()
  cli.ts        exponential-codegen: flags, input, output, --check, exit codes
test/
  generate.test.ts   type mapping, generation, both input formats, fetching, compiling generated code, hostile names
  fixtures/          a contentClasses answer and a summary
examples/       runnable examples; _mock/ holds the mock site, a CLI runner and a datatypes stand-in
scripts/        build, test, docs and examples tooling (doc-fixture.mjs: a generated module for the docs' blocks)
docs/           these documents; api-reference.md is generated
```

The pipeline: **input** (a `contentClasses` answer from `fetchDescription`, or a file) -> **normalize** (both formats
to `SchemaDescription`, strict about required keys, lenient about extra ones) -> **generate** (a pure function of the
description and options: same input, same bytes) -> **output** (stdout, a file, or a comparison).

Design rules:

- **No runtime dependencies**; the command uses only `node:` modules.
- **Deterministic output**: no dates, no random names, the server's order. `--check` depends on it.
- **The server names, the generator keeps**: rename only to keep TypeScript valid (`Content_` prefix, `_2`), never for
  style.
- **Server text is data**: every value from the description goes through `JSON.stringify`, the identifier check, or
  the comment escaping. Never interpolate server text into code without one of them.
- **Type-only coupling** to `@exponentialcms/datatypes`: the generated module imports types only.

## Build

| Script | Does |
|---|---|
| `npm run build` | cleans `dist/`, compiles ESM and CommonJS, marks `dist/cjs` as CommonJS |
| `npm run typecheck` | `tsc --noEmit` over `src` and `test` |
| `npm run lint` | ESLint (typescript-eslint strict) |
| `npm test` | compiles `test/` and runs it with `node --test` |
| `npm run docs:api` | regenerates `docs/api-reference.md` from the TSDoc of `src/` |
| `npm run docs:check` | fails on a stale API reference or an export without TSDoc or `@example`; generates `build-docs/exponential.ts` from `scripts/doc-fixture-classes.json`; type-checks every code block of README, docs and example READMEs against the built package |
| `npm run examples` | compiles `examples/` and runs each `main.ts` (they start a local mock server and run the built command) |

`docs:check` and `examples` import the package by its own name (resolved to `dist/`): run `npm run build` first. On a
shared host, run builds niced and one at a time.

## CI

`.github/workflows/ci.yml`, job `check` on Node 20, 22 and 24 for every push to `main`, every pull request and on
demand: lint, typecheck, test, build, docs:check, examples, `npm pack --dry-run`. A pull request is mergeable only when
all three are green.

Job `runtimes` (the shared `runtimes.yml`) runs `test/runtime/cases.mjs` in Node.js, Bun, Deno and workerd against an
echo server. The cases import a committed fixture in `test/runtime/fixtures/`: the module the generator writes from
`test/fixtures/content-classes.json`, its compiled JavaScript, and the recorded answer with the expected text. After
a change to the generator's output, rebuild and rewrite it, then commit the three files:

```bash
npm run build && node scripts/runtime-fixture.mjs
node scripts/runtime-fixture.mjs --check   # what npm test also checks
```

## Documentation rules

- Every export of `src/index.ts` has a TSDoc summary and an `@example` with a ` ```ts ` block (enforced).
- `docs/api-reference.md` is generated; never edit it by hand.
- Every Markdown code block names its language; TypeScript blocks compile (they may import `./exponential.js`, the
  generated demo module, and use the ambient names of `scripts/doc-globals.d.ts`).
- Every page opens with **What this is / When to use it** and a quick example; terms as in [glossary.md](glossary.md).
- A new flag or option: TSDoc or usage text, a row in [configuration.md](configuration.md), [cli.md](cli.md) when it
  is a flag, an example, a `CHANGELOG.md` line.
- `exponential-background.md`, `glossary.md` and `upgrading.md` are shared with the other `@exponentialcms/*`
  packages: change them in all of them.

## Adding a value type or a datatype

When the kernel (or a schema extension) maps a datatype to a new GraphQL type, say `Video`:

1. Add the value type `Video` to `@exponentialcms/datatypes` (and its string format to `FieldValueInputs` if mutations
   write it as a value), and release that package first.
2. Here, add `'Video'` to `VALUE_TYPES` in `src/generate.ts`; fields of that type then become `Exp.Video` instead of
   `unknown`.
3. If the datatype has a value format, add the datatype to `VALUE_DATATYPES`; if it is a file, to `FILE_DATATYPES`
   (left out of `FieldInputsByClass`).
4. Add a field of it to `test/fixtures/content-classes.json` and assertions to `test/generate.test.ts`, including the
   compile test with the stand-in datatypes module.
5. Update [type-mapping.md](type-mapping.md) and [generated-module.md](generated-module.md), and the datatype table of
   `exponential-background.md` in every package.

A newly mapped type changes generated output for existing schemas (`unknown` becomes `Exp.Video`). That narrows
types users may rely on: treat it as a minor change with a clear changelog line, since `unknown` was unusable without
a cast anyway.

## Adding a field fact

When `contentClasses` gains a field-level fact (say `maxLength`):

1. Add it to `DESCRIPTION_QUERY` (only once the kernels you support have it; an unknown field fails the whole query
   with `VALIDATION` on older kernels).
2. Read it in `normalizeDescription` (optional, type-checked), add it to `ClassFieldDescription`.
3. Write it where it helps: `CLASS_FIELDS` facts, the field comment.
4. Tests, docs, changelog.

## Adding a reserved name

A new export of the generated module must be added to `RESERVED`, so a class with that type name is renamed instead
of clashing. That is a change of output for such schemas: note it in the changelog.

## Regenerating from the schema (for this package)

The package has no generated code of its own. Its fixtures mirror the kernel's answers: when the kernel changes
`contentClasses` or the summary format (`exp-graphql-schema-summary/1`), record new fixtures from a demo site
(`DESCRIPTION_QUERY`, and `./console exp:graphql:schema --format=summary`), update `normalizeDescription`, and keep
reading the old format as long as supported kernels write it. `scripts/doc-fixture-classes.json` is the examples' mock
answer as JSON; keep the two in step.

## Release checklist

Releases are made by a maintainer, by hand. **A published version is permanent**: never changed, replaced or
withdrawn, on npm or as a git tag. A mistake is fixed by the next version.

1. Choose the version by [upgrading.md](upgrading.md). Check what exists first:
   `git fetch --tags && git tag -l 'v*' --sort=version:refname | tail -5` and `npm view @exponentialcms/codegen versions`.
2. If `@exponentialcms/datatypes` gained types the generator now uses, release that first and say in the changelog
   which datatypes version the generated modules need.
3. Update `version` in `package.json` and the `CHANGELOG.md` heading (with the date), in one commit.
4. Clean checkout: `npm ci` and the full check; CI green on `main`.
5. Generate a module from a real demo site and compile a small project against it with the released datatypes
   package.
6. `npm pack` and inspect: `dist/` with `dist/esm/cli.js` executable (`#!/usr/bin/env node`), `src/`, `docs/`,
   `README.md`, `LICENSE`, `CHANGELOG.md`; no `build-*`, no fixtures with keys.
7. Tag `v<version>`, push the tag, publish with the maintainers' credentials, create the GitHub release. Never move or
   re-create a tag; never re-publish a version.
