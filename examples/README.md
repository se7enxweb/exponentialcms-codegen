# Examples

**What this is.** Runnable programs that cover every export of `@exponentialcms/codegen` and every use of its command.
Each runs against the mock site in [`_mock/`](_mock/site.ts), asserts what it produces, and runs in CI. **When to use
it.** Copy the one closest to your need.

Quick example, run them all:

```bash
npm ci && npm run build && npm run examples
```

Run one by its number: `npm run examples -- 05`.

| # | Example | Shows |
|---|---|---|
| 01 | [quickstart](01-quickstart/) | `fetchDescription`, `generate` |
| 02 | [from-a-file](02-from-a-file/) | `normalizeDescription` with a `contentClasses` answer and a summary |
| 03 | [cli-from-a-site](03-cli-from-a-site/) | `--url`, `--siteaccess`, `--api-key-env`, `--out`, refusal without a key |
| 04 | [cli-input-and-stdout](04-cli-input-and-stdout/) | `--input`, standard output, `--datatypes` |
| 05 | [cli-check-in-ci](05-cli-check-in-ci/) | `--check`, `--help`, every exit code |
| 06 | [errors](06-errors/) | every failure of the library |
| 07 | [type-mapping](07-type-mapping/) | `typeScriptType` with every kind of reference |
| 08 | [names-and-banner](08-names-and-banner/) | `GenerateOptions`, renamed and quoted names, injection guards |
| 09 | [using-generated-types](09-using-generated-types/) | every export of a generated module, compiled with TypeScript |
| 10 | [regenerate-on-schema-change](10-regenerate-on-schema-change/) | `SCHEMA_HASH` against the site's hash |
| 11 | [description-query](11-description-query/) | `DESCRIPTION_QUERY` with a client of your own |

## The mock

| File | |
|---|---|
| `_mock/site.ts` | `CONTENT_CLASSES` and `SUMMARY` (demo classes), `mockFetch()` for the library, `startMockServer()` (a real HTTP server on 127.0.0.1) for the command |
| `_mock/cli.ts` | `runCli(args, env)`: runs the built `dist/esm/cli.js` like `npx exponential-codegen` |
| `_mock/datatypes-stub.ts` | a small stand-in of `@exponentialcms/datatypes` to compile generated code |

## Using an example against a real site

Replace `fetch: site.fetch` (or the mock server's URL) with your site's address and pass a real key from the
environment. Generated text then follows your classes, so adjust the assertions.

## How they are checked

`npm run examples` compiles `examples/**/*.ts` (strict) and runs each `main.js` with Node; exit 0 is a pass. Examples
write only below `build-examples/`.
