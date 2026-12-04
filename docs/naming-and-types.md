# Names (deep dive)

**What this is.** Where the names of the generated interfaces and properties come from, and the few cases where the
generator changes them. **When to use it.** A type or field is not named as you expected, or you choose a naming style
for a new site.

Quick example: the class `ng_article` with the attribute `short_title`, in each naming style of the server:

| `NamingStyle` | Interface | Property |
|---|---|---|
| `identifier` (default) | `ng_article` | `short_title` |
| `pascal` | `NgArticle` | `shortTitle` |
| `map` | `TypeNames[ng_article]`, e.g. `Article` | `FieldNames[ng_article/short_title]`, e.g. `shortTitle` |

## The server names, the generator keeps

The server already makes every name valid GraphQL and unique: characters other than letters, digits and `_` become
`_`; a leading digit gets `_`; an attribute named like a field of `Content` gets the suffix `_field` (`name` becomes
`name_field`); a class named like a schema type gets the suffix `Content` (`image` becomes `ImageContent` in
`pascal`); clashes get `_2`, `_3`. The generator uses those names as they are, so a generated property is exactly the
field you write in a query.

| Name | Used for | Comes from |
|---|---|---|
| interface name | the TypeScript type | the class's `typeName`, adjusted only as below |
| `__typename` literal | matching answers | `typeName`, never adjusted |
| `classIdentifier` literal, keys of `ContentByClass`, `CLASS_FIELDS`, `FieldInputsByClass` | narrowing, facts, mutations | the class identifier |
| property names of the interface | reading answers | the field's `fieldName` |
| keys inside `CLASS_FIELDS.<class>` and `FieldInputsByClass.<class>` | mutations | the attribute identifier |

## When the generator renames a type

GraphQL allows type names TypeScript does not, and the module has exports of its own. The interface is then named
`Content_<typeName>` (with characters other than letters, digits, `_` and `$` as `_`):

| `typeName` | Interface | Why |
|---|---|---|
| `ng_article` | `ng_article` | valid and free |
| `class`, `type`, `string`, `object`, `unknown`, `any` ... | `Content_class` ... | a reserved word or a built-in type name of TypeScript |
| `AnyContent`, `ContentByClass`, `ClassIdentifier`, `CLASS_FIELDS`, `SCHEMA_HASH`, `Exp`, `FieldInputsByClass`, `LANGUAGES`, `isClass` | `Content_AnyContent` ... | one of the module's own names |
| `my-type` (from a summary or a hand-made description) | `Content_my_type` | not an identifier |
| a name already used by an earlier class | `<name>_2`, `_3` ... | unique within the module |

Properties are never renamed: a field name that is not an identifier is quoted (`"my-field": string | null`).

## Choosing a style for a new site

- `identifier` keeps the administration's identifiers: easiest for teams that work in both.
- `pascal` reads like TypeScript; field names lose underscores.
- `map` lets you name the important classes yourself (`Article` for `ng_article`).

Choose before front ends depend on it: changing the style renames every type and field in every query, and changes
the schema hash. Regenerate and fix the queries in the same change.

## Names in mutations

Mutations take **attribute identifiers**, whatever the style. That is why `FieldInputsByClass` and `CLASS_FIELDS` are
keyed by identifier, while the interfaces use field names. `CLASS_FIELDS.<class>.<identifier>.field` maps one to the
other.
