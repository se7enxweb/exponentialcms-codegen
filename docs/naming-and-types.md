# Names and types

| GraphQL | TypeScript |
|---|---|
| `String`, `ID` | `string` |
| `Int`, `Float` | `number` |
| `Boolean` | `boolean` |
| `Content` | `AnyContent` (every class of the schema) |
| `Image`, `RichText`, `Price`, `Link`, `SelectionOption`, `Country`, `Author`, `Matrix`, `GeoLocation`, `Rating`, `Metadata`, `EnhancedLink`, `OptionList`, `OptionGroup`, `Range`, `CurrencyPrice`, `EnumValue`, `Tag`, `Location` | the type of the same name in `@exponentialcms/datatypes` |
| a type of a schema extension the SDK does not know (`Layout`) | `unknown` |
| `T` (nullable) | `T \| null` |
| `[T!]!` | `T[]` |

The names of types and fields come from the server, which already makes them valid and unique (the suffixes `_field`
and `Content`, `_2` for a clash). The generator only renames a type whose name is a reserved word of TypeScript or
one of its own exports (`Content_<name>`).
