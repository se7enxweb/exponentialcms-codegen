# 02: Generate from a file

**Shows:** `normalizeDescription()` with the two input formats, `SchemaDescription` fields (`siteaccess`,
`languages`, `schemaHash`, `source`), and what a summary loses.

```bash
npm run build && npm run examples -- 02
```

| Input | Has GraphQL types | Has siteaccess and languages | Needs |
|---|---|---|---|
| a `contentClasses` answer (`{ data: { siteaccess, contentClasses } }`, or without `data`) | yes | yes | a key with `graphql:read` |
| `./console exp:graphql:schema --format=summary` (`{ schemaHash, classes: [{ identifier, type, fields: [{ attribute, field, datatype }] }] }`) | no | no | shell access to the server |

Without `graphqlType`, every field is typed `string | null` (its text form). Prefer the `contentClasses` answer when
you can; use the summary for kernels before `contentClasses` existed, or where the build has no network.
