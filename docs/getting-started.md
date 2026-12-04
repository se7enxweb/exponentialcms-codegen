# Getting started

**What this is.** A guided first hour with `@exponentialcms/codegen`: from an empty project to typed content, checked
in CI. **When to use it.** You have (or want) TypeScript types for the content classes of an Exponential siteaccess.
Each step builds on the previous one; stop whenever you have what you need.

Quick example, the whole idea in one command:

```bash
EXPONENTIAL_API_KEY=expk_... npx exponential-codegen --url https://www.example.com --siteaccess site --out src/exponential.ts
```

```ts
import { isClass, type ng_article } from './exponential.js';
```

## What you get

Exponential builds its GraphQL schema from the **content classes** of each siteaccess: every class is a type, every
attribute a field. The generator reads that description and writes one TypeScript module with:

| Export | What it is |
|---|---|
| one interface per class (`ng_article`, `folder` ...) | every field of the class with its TypeScript type, extending `ContentBase` |
| `AnyContent` | the union of all classes |
| `ContentByClass`, `ClassIdentifier` | the map from class identifier to interface, and its keys |
| `isClass(content, identifier)` | narrows a content to its class |
| `CLASS_FIELDS` | the facts of every field as constants: field name, datatype, required, translatable, options |
| `FieldInputsByClass` | the field values a mutation writes, per class |
| `SCHEMA_HASH`, `LANGUAGES` | the schema hash the module was made from, the siteaccess's languages |

## Before you start

| You need | Why | Check |
|---|---|---|
| Node.js 20 or later | the command and the library | `node --version` |
| an Exponential site with the GraphQL API on, kernel 6.0.15 (2026-12-03) or later for `contentClasses` | the description comes from it | see [exponential-background.md](exponential-background.md#switching-the-api-on) |
| a personal API key with the scope `graphql:read` | the class list is the schema, readable only by signed-in requests by default | My account > API access on the site |
| `@exponentialcms/datatypes` in your project | the generated module imports its value types | `npm ls @exponentialcms/datatypes` |

No network to the site, or an older kernel? Generate from a file the server writes (step 3).

## Step 1: install

```bash
npm install --save-dev @exponentialcms/codegen
npm install @exponentialcms/datatypes
```

The generator is a development tool; the generated module needs only `@exponentialcms/datatypes` at type level
(it imports types only, so nothing of it ends up in your bundle). More: [installation.md](installation.md).

## Step 2: generate from the site

```bash
export EXPONENTIAL_API_KEY=expk_...      # a key with graphql:read; never commit it
npx exponential-codegen --url https://www.example.com --siteaccess site --out src/exponential.ts
# wrote src/exponential.ts: 88 classes, schema 50c68965a5da
```

Add a script so nobody has to remember the flags:

```json
{
  "scripts": {
    "codegen": "exponential-codegen --url $EXPONENTIAL_URL --siteaccess site --out src/exponential.ts",
    "codegen:check": "exponential-codegen --url $EXPONENTIAL_URL --siteaccess site --out src/exponential.ts --check"
  }
}
```

## Step 3: or generate from a file

On the server (no key needed, any kernel with the command):

```bash
./console exp:graphql:schema --format=summary --siteaccess=site > summary.json
```

Anywhere:

```bash
npx exponential-codegen --input summary.json --out src/exponential.ts
```

A summary has no GraphQL types, so every field is typed as its text (`string | null`). Prefer the site when you can.
A saved `contentClasses` answer works with `--input` too and keeps the types.

## Step 4: use the types

A query asks for some fields; its answer is a `Pick` of the interface:

```ts
import type { ng_article } from './exponential.js';

type Teaser = Pick<ng_article, 'name' | 'url' | 'title' | 'intro'>;
```

Lists and relations hold mixed classes; narrow them:

```ts
import { isClass, type AnyContent } from './exponential.js';

declare const children: AnyContent[];
for (const child of children) {
  if (isClass(child, 'ng_article')) {
    console.log(child.title); // typed as the article's field
  }
}
```

Type the input of a mutation:

```ts
import type { FieldInputsByClass } from './exponential.js';

const create: FieldInputsByClass['ng_article'] = { title: 'Ten minutes of mobility' };
const update: Partial<FieldInputsByClass['ng_article']> = { title: 'Twelve minutes of mobility' };
```

Read field facts at run time (form builders, validation):

```ts
import { CLASS_FIELDS } from './exponential.js';

for (const [identifier, facts] of Object.entries(CLASS_FIELDS.ng_article)) {
  console.log(identifier, facts.datatype, facts.required ? 'required' : 'optional');
}
```

The blocks of these documents that import `./exponential.js` are compiled in CI against a module generated from the
demo classes of the examples (`folder`, `ng_article`, `image`), so they show code that really type-checks.

## Step 5: keep it current in CI

```bash
npx exponential-codegen --url "$EXPONENTIAL_URL" --siteaccess site --out src/exponential.ts --check
```

Exit 1 when the file is not what the site's schema gives: a class changed, so your code may be wrong. Commit the
generated file; regenerate when the check fails. More: [regenerating.md](regenerating.md).

## Where next

| You want to | Read |
|---|---|
| every flag of the command | [cli.md](cli.md) |
| every export of a generated module, in detail | [generated-module.md](generated-module.md) |
| how GraphQL types become TypeScript types | [type-mapping.md](type-mapping.md) |
| how type and field names are chosen | [naming-and-types.md](naming-and-types.md) |
| the library instead of the command | [api-reference.md](api-reference.md) |
| copy-paste programs | [examples/](../examples/README.md) |
