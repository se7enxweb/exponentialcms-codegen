# 07: Type mapping

**Shows:** `typeScriptType(graphqlType, contentType?, namespace?)` for every kind of type reference.

```bash
npm run build && npm run examples -- 07
```

| GraphQL | TypeScript |
|---|---|
| `String`, `ID` | `string` |
| `Int`, `Float` | `number` |
| `Boolean` | `boolean` |
| `Content` | `AnyContent` (the union of every class) |
| a value type of `@exponentialcms/datatypes` (`Image`, `RichText`, `Tag` ...) | `Exp.<name>` |
| any other named type (a schema extension's `Layout`) | `unknown` |
| nullable `T` | `T \| null` |
| `[T]` | `T[]` (with `(T \| null)[]` for nullable items) |
| `null` / missing | `string \| null` |

The full list of value types is in [docs/type-mapping.md](../../docs/type-mapping.md).
