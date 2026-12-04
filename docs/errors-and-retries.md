# Errors and retries

**What this is.** Every failure of the generator, how it is reported by the library and by the command, and how to add
retries and timeouts. **When to use it.** A run failed, or you are writing a robust build step.

Quick example:

```ts
import { fetchDescription } from '@exponentialcms/codegen';

try {
  await fetchDescription({ url: 'https://www.example.com', apiKey: process.env['EXPONENTIAL_API_KEY'] ?? '' });
} catch (error) {
  console.error(error instanceof Error ? error.message : error); // e.g. "https://www.example.com/api/graphql: INTROSPECTION_DISABLED ..."
}
```

## Library errors

| Function | Thrown | When | Message |
|---|---|---|---|
| `fetchDescription` | `Error` | the answer is not JSON | `<endpoint> answered <status> without JSON` |
| | `Error` | the answer has GraphQL errors | `<endpoint>: <CODE> <message>; ...` plus a hint for two codes |
| | the runtime's error | DNS, TLS, refused connection | e.g. `TypeError: fetch failed` |
| | `TypeError` | the answer is JSON but not a description | as `normalizeDescription` |
| `normalizeDescription` | `TypeError` | not an object | `The description is not an object` |
| | `TypeError` | no list of classes | `The description has no contentClasses (or classes)` |
| | `TypeError` | a class is not an object | `Class <n> is not an object` |
| | `TypeError` | a field is not an object | `Field <n> of <class> is not an object` |
| | `TypeError` | a missing identifier, type name, field name or datatype | `<where>: <key> is missing` |
| `typeScriptType`, `generate` | `TypeError` | a GraphQL type reference that does not parse | `Not a GraphQL type: <reference>` |

Hints added by `fetchDescription`:

| Code | Hint | Fix |
|---|---|---|
| `INTROSPECTION_DISABLED` | `(sign in with an API key that has graphql:read: --api-key-env)` | pass a key |
| `VALIDATION` | `(the site's kernel has no contentClasses yet: use --input with exp:graphql:schema --format=summary)` | upgrade the kernel, or use a summary |

Other codes you may see: `DISABLED` (the API is off in that siteaccess, HTTP 404), `FORBIDDEN` (a key limited to
another siteaccess), `RATE_LIMITED` (HTTP 429), `INTERNAL`. The HTTP status itself is not checked: an error status
with a GraphQL body is reported by its codes; one without JSON by its status.

## Command errors

The command prints `exponential-codegen: <message>` to standard error and exits **2** for every exception above and
for usage errors. Exit **1** is reserved for `--check` finding a stale file. See [cli.md](cli.md#what-it-does-step-by-step).

## Retries and timeouts

The generator sends **one** request and has **no** timeout and **no** retries. A build that must survive a short
outage of the site wraps it. With the library:

```ts
import { fetchDescription, type SchemaDescription } from '@exponentialcms/codegen';

async function fetchWithRetries(attempts = 4): Promise<SchemaDescription> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetchDescription({
        url: 'https://www.example.com',
        apiKey: process.env['EXPONENTIAL_API_KEY'] ?? '',
        fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(15_000) }),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const permanent = /INTROSPECTION_DISABLED|VALIDATION|DISABLED|FORBIDDEN/.test(message);
      if (permanent || attempt >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt));
    }
  }
}
```

With the command, use your CI's step retry and timeout, or a shell loop:

```bash
for i in 1 2 3; do npx exponential-codegen --url "$EXPONENTIAL_URL" --out src/exponential.ts && break; sleep 10; done
```

Do not retry `--check` failures (exit 1): they are an answer, not an outage.

## Partial results

There are none: a run either writes the whole module or nothing. With `--out`, the file is written only after the
whole module was generated, so a failure never leaves a half-written file behind (a crash during the write itself is
the only exception).
