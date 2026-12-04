# Authentication

**What this is.** Which credentials the generator needs, why, how to pass them safely, and the alternatives without a
key. **When to use it.** Before the first run against a site, and when setting up CI.

Quick example:

```bash
EXPONENTIAL_API_KEY=expk_... npx exponential-codegen --url https://www.example.com --siteaccess site --out src/exponential.ts
```

## Why a key

The generator asks the root query `contentClasses`, which describes the schema. The server answers it only where
**introspection** is allowed: `Introspection=signed-in` by default, so anonymous requests get
`INTROSPECTION_DISABLED`. A personal API key with the scope `graphql:read` signs the request in.

| `graphql.ini Introspection` | Anonymous | With a key |
|---|---|---|
| `signed-in` (default) | refused (`INTROSPECTION_DISABLED`) | answered |
| `enabled` | answered | answered |
| `disabled` | refused | refused: use `--input` with a summary |

## Making a key

On the site: My account > API access, scope **Read content through GraphQL** (`graphql:read`), or on the server:

```bash
./console exp:graphql:enable --siteaccess=site --key-for=codegen --apply
```

The key is shown once. Use a dedicated user (`codegen`) whose roles only read: the class list does not depend on the
user's content policies, so no editing rights are needed. Limit the key to the siteaccesses you generate for.

## Passing it

| Tool | How |
|---|---|
| the command | the **name** of an environment variable: `--api-key-env` (default `EXPONENTIAL_API_KEY`); never the key on the command line, where it would show in process lists and shell history |
| the library | `fetchDescription({ apiKey })`, read from your secret store |
| CI | a secret mapped to the variable (`env: EXPONENTIAL_API_KEY: ${{ secrets.EXPONENTIAL_API_KEY }}`) |

```ts
import { fetchDescription } from '@exponentialcms/codegen';

const fetched = await fetchDescription({ url: 'https://www.example.com', apiKey: process.env['EXPONENTIAL_API_KEY'] ?? '' });
```

An unset or empty variable sends no `Authorization` header (an anonymous request), which the default server setting
refuses with a hint to `--api-key-env`.

## Without a key

- **The summary**: `./console exp:graphql:schema --format=summary --siteaccess=site` on the server, then `--input`.
  Needs shell access, no key; the output has no GraphQL types.
- **A recorded answer**: someone with a key saves the answer of `DESCRIPTION_QUERY` once; the build generates from the
  file.

## What the key can do elsewhere

A `graphql:read` key reads content with its owner's policies anywhere the API is on. Treat it as a secret: it must
never reach a browser bundle. The generated module contains no key, no URL credentials and no content, only class
facts.
