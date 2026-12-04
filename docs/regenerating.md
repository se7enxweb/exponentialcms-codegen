# Regenerating from the schema (deep dive)

**What this is.** When and how to regenerate the module so your types always match the site: the schema hash, checks
in CI, at run time, and long-term maintenance. **When to use it.** Setting up a project for the long run.

Quick example, the CI check:

```bash
npx exponential-codegen --url "$EXPONENTIAL_URL" --siteaccess site --out src/exponential.ts --check || {
  echo "content classes changed: run npm run codegen and commit"; exit 1; }
```

## What changes the schema

The **schema hash** (12 hexadecimal digits) changes whenever the schema of a siteaccess changes:

- a class is added, removed or changed (a new attribute, a changed datatype, required or translatable);
- `NamingStyle` or the `[GraphQLNaming]` maps change;
- `ClassList[]`, `ExcludedClassList[]`, `HiddenFieldList[]`, `HiddenDatatypeList[]` change;
- a schema extension is switched on or off.

Content changes (publishing, moving) never change it.

## Where to see it

| Where | How |
|---|---|
| the generated module | `export const SCHEMA_HASH = "..."` and the banner |
| any answer of the API | the header `X-GraphQL-Schema`, `extensions.schemaHash`; `ClientResult.schemaHash` of `@exponentialcms/client` |
| a query | `{ siteaccess { schemaHash } }` (no introspection needed) |
| the server | `./console exp:graphql:status --siteaccess=site` |

## Strategies

| Strategy | How | Catches a change |
|---|---|---|
| check in CI | `--check` on every build | at the next build |
| nightly check | a scheduled CI job with `--check` | within a day, before any deploy |
| run-time warning | compare `SCHEMA_HASH` with the hash of answers | at once, in production logs |
| regenerate on demand | `npm run codegen` when an administrator announces a change | when people remember |

Use the first two together; add the third for long-lived apps:

```ts
import { SCHEMA_HASH } from './exponential.js';

/** Logs once when an answer of the site was made by another schema than the types. */
let warned = false;
export async function graphql(query: string, variables?: Record<string, unknown>): Promise<unknown> {
  const response = await fetch('https://www.example.com/api/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const served = response.headers.get('X-GraphQL-Schema');
  if (!warned && served && served !== SCHEMA_HASH) {
    warned = true;
    console.warn(`the site's schema is ${served}, the types are for ${SCHEMA_HASH}: regenerate`);
  }
  return response.json();
}
```

With `@exponentialcms/client`, the same check fits in a middleware's `onResponse` (`headers.get('X-GraphQL-Schema')`)
or reads `result.schemaHash`.

## What to do when the check fails

1. `npm run codegen` and look at the diff of the module.
2. Removed or renamed fields: the type check shows every use; fix the queries too (the server refuses unknown fields
   with `VALIDATION`).
3. Added fields: nothing breaks; use them when you need them.
4. Commit the module with the fixes.

## Regenerating without the site

Commit a summary or a recorded `contentClasses` answer, and regenerate from it. Refresh the file from the server when
the hash changes (an administrator can run `./console exp:graphql:schema --format=summary --siteaccess=site`).

## Long-term maintenance

- Keep the generator's version pinned like any dev dependency; after upgrading it, regenerate and review the diff
  even if the schema did not change ([upgrading.md](upgrading.md)).
- Keep one module per siteaccess you read.
- When a siteaccess is retired, delete its module and let the type check show the code that used it.
- Treat a schema change like an API change of a service you depend on: announce it, check it, deploy the front end
  and the classes in the right order (add fields before front ends use them; remove them after front ends stopped).
