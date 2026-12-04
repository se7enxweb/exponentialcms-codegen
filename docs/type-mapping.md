# Type mapping (deep dive)

**What this is.** How each GraphQL type reference of a field becomes a TypeScript type, for every datatype of
Exponential. **When to use it.** A field has a type you did not expect, or you map a datatype of your own.

Quick example:

```ts
import { typeScriptType } from '@exponentialcms/codegen';

typeScriptType('[Tag!]!'); // 'Exp.Tag[]'
typeScriptType('Image');   // 'Exp.Image | null'
```

## The rules

| GraphQL | TypeScript |
|---|---|
| `String`, `ID` | `string` |
| `Int`, `Float` | `number` |
| `Boolean` | `boolean` |
| `Content` | `AnyContent` (the union of every class of the module) |
| a value type (below) | `Exp.<name>` from `@exponentialcms/datatypes` |
| any other named type | `unknown` |
| `T` (nullable) | `T \| null` |
| `T!` | `T` |
| `[T!]!` | `T[]` |
| `[T]` | `(T \| null)[] \| null` |
| no `graphqlType` (a summary) | `string \| null` |

Value types: `RichText`, `Image`, `ImageVariation`, `BinaryFile`, `Price`, `Link`, `SelectionOption`, `Country`,
`Author`, `Matrix`, `GeoLocation`, `Rating`, `Metadata`, `EnhancedLink`, `OptionList`, `OptionGroup`, `Range`,
`CurrencyPrice`, `EnumValue`, `Tag`, `Location`.

## By datatype

The server decides the GraphQL type of each datatype; the generator maps that type. With the kernel's mapping:

| Datatype | GraphQL | Generated field type |
|---|---|---|
| `ezstring`, `eztext`, `ezemail`, `ezisbn`, `ezidentifier` | `String` | `string \| null` |
| `ezinteger` / `ezfloat` | `Int` / `Float` | `number \| null` |
| `ezboolean` | `Boolean` | `boolean \| null` |
| `ezdate`, `ezdatetime`, `eztime` | `String` | `string \| null` (ISO 8601, `2026-10-29`, `13:45:00`) |
| `ezxmltext` | `RichText` | `Exp.RichText \| null` |
| `ezimage` | `Image` | `Exp.Image \| null` |
| `ezbinaryfile`, `ezmedia` | `BinaryFile` | `Exp.BinaryFile \| null` |
| `ezprice` | `Price` | `Exp.Price \| null` |
| `ezurl` | `Link` | `Exp.Link \| null` |
| `ezselection` | `[SelectionOption!]!` | `Exp.SelectionOption[]` |
| `ezcountry` | `[Country!]!` | `Exp.Country[]` |
| `ezkeyword`, `sckenhancedselection`, `ngclasslist` | `[String!]!` | `string[]` |
| `ezauthor` | `[Author!]!` | `Exp.Author[]` |
| `ezmatrix` | `Matrix` | `Exp.Matrix \| null` |
| `ezobjectrelation` | `Content` | `AnyContent \| null` |
| `ezobjectrelationlist` | `[Content!]!` | `AnyContent[]` |
| `ezgmaplocation` | `GeoLocation` | `Exp.GeoLocation \| null` |
| `ezsrrating` | `Rating` | `Exp.Rating \| null` |
| `xrowmetadata` | `Metadata` | `Exp.Metadata \| null` |
| `ngenhancedlink` | `EnhancedLink` | `Exp.EnhancedLink \| null` |
| `ezoption` / `ezmultioption` / `ezrangeoption` | `OptionList` / `[OptionGroup!]!` / `Range` | `Exp.OptionList \| null` / `Exp.OptionGroup[]` / `Exp.Range \| null` |
| `ezmultiprice` / `ezenum` | `[CurrencyPrice!]!` / `[EnumValue!]!` | arrays of those |
| `eztags` | `[Tag!]!` | `Exp.Tag[]` |
| `ezsubtreesubscription` | `Boolean` | `boolean \| null` |
| any datatype without a mapping (`mapped: false`) | `String` | `string \| null` |
| a schema extension's type the SDK does not know (`Layout`) | `Layout` | `unknown \| null` |

## Why most fields are nullable

The server answers a field `null` when the attribute is empty, when it cannot read its value, or when related content
is not readable by the user. A **required** attribute can still be `null` in an answer (an old version, a translation
without it). The generator follows the schema, which only marks lists as non-null. Check for `null`.

## `unknown` fields

A field of a type the SDK has no value type for (an extension's own type) is `unknown`: you must narrow it yourself.
Either declare the shape you query:

```ts
interface LayoutValue { id: number; identifier: string }
function asLayout(value: unknown): LayoutValue | null {
  return typeof value === 'object' && value !== null && 'identifier' in value ? (value as LayoutValue) : null;
}
```

or generate with `--datatypes` pointing at a module of your own that re-exports `@exponentialcms/datatypes` and adds
the type: the generator still writes `unknown` for names outside its list (see [maintainers.md](maintainers.md) to add
one).

## Using your own value types

`--datatypes ./my-types.js` (or `datatypesModule`) changes only the import. That module must export every name the
generated file uses: `ContentBase`, `FieldValueInputs` and each value type that appears.

```ts
// my-types.ts: everything of the value types module, re-exported (in your project: '@exponentialcms/datatypes'),
// plus types of your own next to them
export type * from './datatypes.js';
export interface LayoutValue { id: number; identifier: string }
```
