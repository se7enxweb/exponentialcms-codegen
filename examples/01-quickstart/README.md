# 01: Quick start (in code)

Reads the content classes of a siteaccess with `fetchDescription()` and writes the module with `generate()`.

**Shows:** `fetchDescription()`, `FetchDescriptionOptions` (`url`, `siteaccess`, `apiKey`, `fetch`), `generate()`,
`SchemaDescription` (`classes`, `schemaHash`, `source`).

```bash
npm run build && npm run examples -- 01
```

Against a real site, leave out `fetch` and pass a key with the scope `graphql:read` (the class list is the schema,
which only signed-in requests may read by default). Most projects use the command line instead: example 03.
