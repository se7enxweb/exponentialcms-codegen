# The command line (deep dive)

**What this is.** Everything about `exponential-codegen`: how it reads its input, what it writes where, every flag
combination, exit codes, and how to use it in package scripts and CI. **When to use it.** Setting up generation in a
project or a pipeline.

Quick example:

```bash
npx exponential-codegen --url https://www.example.com --siteaccess site --out src/exponential.ts
```

## What it does, step by step

1. Parses the flags (strict: an unknown flag is an error, exit 2).
2. `--check` without `--out`: exit 2. Neither `--url` nor `--input`: the usage, exit 2. `--help`: the usage, exit 0.
3. With `--input`: reads the file, parses JSON, normalizes it (`normalizeDescription`), sets the source to the path.
4. Otherwise: reads the key from the environment variable named by `--api-key-env` (default `EXPONENTIAL_API_KEY`)
   and asks the site (`fetchDescription`): one `POST` to `/api/graphql`.
5. Generates the module (`generate`, with `--datatypes`).
6. Without `--out`: writes it to standard output, exit 0.
7. With `--check`: compares it with the file (a missing file counts as different); exit 0 or 1.
8. Otherwise: creates the directory, writes the file, prints `wrote <file>: <n> classes, schema <hash>`, exit 0.

Any exception (network, refusal, bad JSON) prints `exponential-codegen: <message>` and exits 2.

## Combinations

| You run | Result |
|---|---|
| `--url U` | the module on standard output |
| `--url U --out F` | `F` written |
| `--url U --out F --check` | exit 0 if `F` is current, 1 if not |
| `--input J` | the module on standard output |
| `--input J --out F [--check]` | as with `--url` |
| `--input J --url U` | `--input` wins; no request is made |
| `--siteaccess S` with `--input` | ignored |
| `--api-key-env V` with `--input` | ignored |
| `--check` alone | exit 2 |
| nothing | usage, exit 2 |

## Package scripts

```json
{
  "scripts": {
    "codegen": "exponential-codegen --url $EXPONENTIAL_URL --siteaccess site --out src/exponential.ts",
    "codegen:check": "exponential-codegen --url $EXPONENTIAL_URL --siteaccess site --out src/exponential.ts --check",
    "codegen:offline": "exponential-codegen --input schema/summary.json --out src/exponential.ts"
  }
}
```

`$EXPONENTIAL_URL` expands in POSIX shells; on Windows use `cross-env` or a `.mjs` script calling the library.

## Several siteaccesses

One module per siteaccess: their classes, naming and languages can differ.

```bash
npx exponential-codegen --url https://www.example.com --siteaccess site --out src/exponential/site.ts
npx exponential-codegen --url https://www.example.com --siteaccess shop --out src/exponential/shop.ts
```

## CI

GitHub Actions:

```yaml
- name: Content types are current
  run: npx exponential-codegen --url "$EXPONENTIAL_URL" --siteaccess site --out src/exponential.ts --check
  env:
    EXPONENTIAL_URL: https://staging.example.com
    EXPONENTIAL_API_KEY: ${{ secrets.EXPONENTIAL_API_KEY }}
```

- Check against the site the build deploys to (staging for a staging build), not production by habit: a class added
  on staging and not yet on production would fail the wrong build.
- A pull request from a fork has no secrets: run the check only where the secret exists, or use `--input` with a
  committed summary.
- A scheduled job (nightly) that runs `--check` tells you about schema changes before a deploy does.

## Offline and air-gapped builds

Commit the summary (or a saved `contentClasses` answer) and generate from it:

```bash
./console exp:graphql:schema --format=summary --siteaccess=site > schema/summary.json   # on the server
npx exponential-codegen --input schema/summary.json --out src/exponential.ts --check
```

A saved `contentClasses` answer keeps the GraphQL types; a summary does not (fields become `string | null`). To
record one, send `DESCRIPTION_QUERY` with a key and save the JSON (example 11).

## Windows

The command is an ESM script with `#!/usr/bin/env node`; npm creates `.cmd` shims, so `npx exponential-codegen` works
in PowerShell and `cmd`. Paths in `--out` may use `\` or `/`.

## Limits

- One siteaccess per run.
- No retry and no timeout: a hanging site hangs the command until the runtime gives up; wrap it in your CI's step
  timeout.
- The whole module is held in memory; a schema of hundreds of classes is still only a few hundred kilobytes.
