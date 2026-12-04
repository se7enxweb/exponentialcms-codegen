# 10: Regenerate when the schema changes

**Shows:** the `SCHEMA_HASH` export of a generated file and the site's `siteaccess { schemaHash }`, used to
regenerate only when something changed.

```bash
npm run build && npm run examples -- 10
```

The hash changes when a class, an attribute or the naming style of the siteaccess changes. Every answer of the API
also carries it in the header `X-GraphQL-Schema` (`ClientResult.schemaHash` of `@exponentialcms/client`), so a
running application can notice that its types are stale. See [docs/regenerating.md](../../docs/regenerating.md).
