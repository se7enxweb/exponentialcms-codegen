# 09: Using the generated types

**Shows:** every export of a generated module: the class interfaces, `AnyContent`, `ContentByClass`,
`ClassIdentifier`, `isClass()`, `CLASS_FIELDS`, `FieldInputsByClass`, `SCHEMA_HASH`, `LANGUAGES`; `Pick` for query
answers; `Partial` for updates. The example compiles the generated module and code that uses it with TypeScript.

```bash
npm run build && npm run examples -- 09
```

It uses a small stand-in of `@exponentialcms/datatypes` (`_mock/datatypes-stub.ts`); in your project, install the
real package. See [docs/generated-module.md](../../docs/generated-module.md).
