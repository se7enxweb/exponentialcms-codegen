# 08: Names, the banner and the datatypes module

**Shows:** `GenerateOptions` (`banner`, `datatypesModule`), how type names are made valid and unique, quoted
property keys, and that values from the server cannot break out of the banner comment.

```bash
npm run build && npm run examples -- 08
```

| The server's type name | The TypeScript name |
|---|---|
| a valid identifier, not taken | itself (`ng_article`) |
| not an identifier (`blog-post`) | `Content_` + the name with invalid characters as `_` (`Content_blog_post`) |
| a reserved word (`class`, `type`, `string` ...) | `Content_class` |
| one of the module's own exports (`AnyContent`, `Exp`, `isClass` ...) | `Content_AnyContent` |
| already used by an earlier class | the name with `_2`, `_3` ... |

`__typename` keeps the schema's own name, so `__typename` checks against server answers still work.
