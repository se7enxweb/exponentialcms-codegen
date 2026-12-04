# Caching and the schema hash

**What this is.** What "caching" means for a code generator: keeping the generated module, knowing when it is stale,
and avoiding needless requests. **When to use it.** Deciding when your build talks to the site.

Quick example, regenerate only when the hash changed:

```ts
import { readFile } from 'node:fs/promises';

const current = /export const SCHEMA_HASH = "([0-9a-f]*)"/.exec(await readFile('src/exponential.ts', 'utf8'))?.[1];
const response = await fetch('https://www.example.com/api/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: '{ siteaccess { schemaHash } }' }),
});
const { data } = (await response.json()) as { data: { siteaccess: { schemaHash: string } } };
if (data.siteaccess.schemaHash !== current) console.log('regenerate');
```

## The generated module is the cache

The module is a snapshot of the schema at one hash. Commit it: builds then need neither the site nor a key, and the
diff shows schema changes. The `SCHEMA_HASH` inside it is the cache key.

## Is it stale?

| Check | Cost on the site | Needs a key |
|---|---|---|
| `{ siteaccess { schemaHash } }` | one tiny query, cacheable as a persisted query | no |
| the header `X-GraphQL-Schema` of an answer you get anyway | none | no |
| `exponential-codegen --check` | one introspection query | yes (by default) |

The hash check is enough to decide; `--check` also proves the generator's output is unchanged (it catches an
upgraded generator too).

## The server's caches

The class list comes from a cache file on the server (rebuilt when a class is stored), so the generator's request is
cheap. It is an ad-hoc query and is never kept in the server's response cache; that is fine for a build step.

## In CI

Cache nothing between runs: the check is one request. Do cache `node_modules` as usual.

## Content caches are not affected

Generated types describe classes, not content. Publishing content changes cache tags and events, never the module.
For caching content answers, see `@exponentialcms/client` (cache tags, webhooks).
