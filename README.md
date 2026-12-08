# @exponentialcms/codegen

[![CI](https://github.com/se7enxweb/exponentialcms-codegen/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-codegen/actions/workflows/ci.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

Generates TypeScript from the contract an [Exponential](https://github.com/se7enxweb/exponential) siteaccess serves,
for developers who query Exponential from TypeScript and want the compiler to know their content model: its OpenAPI
3.1 document (`--openapi`: the value types and a typed REST client), its GraphQL schema (`--sdl`), or the
`contentClasses` of its GraphQL API (`--url`: one interface per class, the union and map of classes, a type guard, the
facts of every field, and the typed field inputs of mutations). The server owns the contract; this package never
defines a content shape itself. A command (`exponential-codegen`) and a library, no runtime dependencies.

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

## Install

> Not on npm yet: until the first release, install from GitHub:
> `npm i -D github:se7enxweb/exponentialcms-codegen` (see [installation](docs/installation.md)).

```bash
npm i @exponentialcms/codegen --save-dev
npm i @exponentialcms/datatypes          # the value types the generated module imports (1.x)
```

No peer dependencies. The command needs Node.js 20 or later; `@exponentialcms/datatypes` is needed only by the
generated module, at type level.

## Quick start

```bash
EXPONENTIAL_API_KEY=expk_... npx exponential-codegen --url https://www.example.com --siteaccess site --out src/exponential.ts
# wrote src/exponential.ts: 88 classes, schema 50c68965a5da
```

Then use the generated module:

```ts
import { isClass, type AnyContent, type FieldInputsByClass, type ng_article } from './exponential.js';

type Teaser = Pick<ng_article, 'name' | 'url' | 'title'>;            // the answer of a query
declare const items: AnyContent[];
const articles = items.filter((c) => isClass(c, 'ng_article'));      // narrowed to ng_article[]
const input: FieldInputsByClass['ng_article'] = { title: 'Hello' };  // what createContent writes
```

No site at hand? `npm run build && npm run examples` runs 11 examples against a mock site.

## From the server's contract: OpenAPI 3.1 or GraphQL SDL

Exponential 6.0.15 serves both formats, generated from its content classes with a hash
(`/api/openapi.json`, `/api/graphql/schema.graphql`). Generate a self-contained module, no runtime dependency:

```bash
# types for every class and value type, the Content union, and a typed REST client (createContentApi)
EXPONENTIAL_API_KEY=expk_... npx exponential-codegen --openapi https://www.example.com/api/openapi.json --out src/exponential.ts
# types and typed GraphQL documents per class (<type>ByNode, <type>ByContentId) for client.request()
EXPONENTIAL_API_KEY=expk_... npx exponential-codegen --sdl https://www.example.com/api/graphql/schema.graphql --out src/exponential-graphql.ts
# from files the server exported (./console exp:api:openapi:export, exp:graphql:schema:export)
npx exponential-codegen --openapi openapi.json --out src/exponential.ts
npx exponential-codegen --openapi openapi.json --out src/exponential.ts --check   # CI: exit 1 when stale
```

The generated client warns through `onSchemaDrift` when the server's `X-Exponential-Schema` differs from the
`SCHEMA_HASH` it was generated from. See the kernel's guide `doc/eng-us/headless/rest-and-openapi.md`.

### Feature sets: every method, request bodies, a module per set

The operations the kernel's feature sets add to the contract (health, services, ... see the kernel's guide
`doc/eng-us/headless/feature-sets.md`) become methods of the same client, whatever their HTTP method: a write
(`POST`, `PUT`, `PATCH`, `DELETE`) takes the properties of its JSON body as named parameters next to its path
parameters, and sends only those as the body. A list in a query parameter is sent comma separated.

```bash
# index.ts (everything) and one module per feature set: health.ts, services.ts ...
npx exponential-codegen --openapi exponential-operations.openapi.json --split-by-set --out src/api
```

Each module exports `create<Set>Api()` (`createHealthApi()` in `health.ts`) with only the methods of its set. The
library does the same:

```ts
import { readFile, writeFile } from 'node:fs/promises';
import { generateSplitBySet, type OpenApiDocument } from '@exponentialcms/codegen';

const document = JSON.parse(await readFile('exponential-operations.openapi.json', 'utf8')) as OpenApiDocument;
for (const [name, code] of Object.entries(generateSplitBySet(document))) {
  await writeFile(`src/api/${name}`, code);
}
```

## Features

- **An interface per content class**, named and typed as the siteaccess's schema (naming styles `identifier`,
  `pascal`, `map`), with the class and attribute names and descriptions as doc comments.
- **`AnyContent`, `ContentByClass`, `ClassIdentifier` and `isClass()`** for relations and mixed lists.
- **`CLASS_FIELDS`**: field name, datatype, required, translatable and selection options of every attribute, as
  constants.
- **`FieldInputsByClass`**: the values `createContent` writes, required where the class requires them, files left to
  uploads.
- **`SCHEMA_HASH` and `LANGUAGES`** to know when the types are stale.
- **Two inputs**: the site (`contentClasses`, with a key) or a file (a recorded answer, or the server's
  `exp:graphql:schema --format=summary`).
- **`--check` for CI**: exit 1 when the file is not what the schema gives.
- **Safe output**: deterministic, and server text can never become code.

## API reference

Every export with its signature and an example: **[docs/api-reference.md](docs/api-reference.md)** (generated from
the TSDoc of the source by `npm run docs:api`). The command is described in [docs/cli.md](docs/cli.md), the module it
writes in [docs/generated-module.md](docs/generated-module.md). The library's main exports:

| Export | What it does |
|---|---|
| `fetchDescription(options)` | asks a site for its content classes (`DESCRIPTION_QUERY`) and answers a `SchemaDescription` |
| `normalizeDescription(input)` | reads a recorded `contentClasses` answer or an `exp:graphql:schema --format=summary` file |
| `generate(description, options)` | the TypeScript module, as text |
| `typeScriptType(graphqlType)` | the TypeScript type of one GraphQL type reference |
| `DESCRIPTION_QUERY` | the GraphQL query that `fetchDescription` sends |

## Configuration

Every flag and option, with exit codes: [docs/configuration.md](docs/configuration.md).

| Flag (command) | Option (library) | Type | Default |
|---|---|---|---|
| `--url <site>` | `fetchDescription({ url })` | string | required unless `--input` |
| `--input <file>` | `normalizeDescription(json)` | path | none |
| `--siteaccess <name>` | `siteaccess` | string | the host's siteaccess |
| `--api-key-env <name>` | `apiKey` (the key itself) | name of an environment variable | `EXPONENTIAL_API_KEY` |
| `--out <file>` | (you write the text) | path | standard output |
| `--datatypes <module>` | `generate(d, { datatypesModule })` | string | `@exponentialcms/datatypes` |
| | `generate(d, { banner })` | string | `Generated by @exponentialcms/codegen from <source>` |
| `--check` | | boolean | `false` |
| | `fetchDescription({ fetch })` | `(input, init) => Promise<Response>` | `globalThis.fetch` |

## Errors

| Error | From | When |
|---|---|---|
| `Error` `<endpoint> answered <status> without JSON` | `fetchDescription` | the site answered something that is not JSON |
| `Error` `<endpoint>: <CODE> <message>` | `fetchDescription` | GraphQL errors; `INTROSPECTION_DISABLED` and `VALIDATION` add a hint |
| the runtime's `TypeError` | `fetchDescription` | DNS, TLS, refused connection (`fetch failed`) |
| `TypeError` | `normalizeDescription` (and `fetchDescription`) | the input is not a description: no class list, a class or field without its identifier, type name, field name or datatype |
| `TypeError` `Not a GraphQL type` | `typeScriptType`, `generate` | a type reference that does not parse |

The command exits 0 when done, 1 when `--check` finds the file stale, 2 on every other failure. Nothing is retried.
Details: [errors and retries](docs/errors-and-retries.md).

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js 20, 22, 24 (command and library) | yes | yes (unit tests, examples, docs) |
| Node.js 22 (library and generated module) | yes | yes (runtime cases against a real HTTP server) |
| Bun 1.x (library and generated module) | yes | yes (runtime cases) |
| Deno 2 (library and generated module) | yes | yes (runtime cases) |
| Cloudflare Workers, workerd (library and generated module) | yes | yes (runtime cases in workerd through Miniflare) |
| TypeScript (generated modules) | 5.x, `strict` | yes (tests, examples and the docs compile generated code) |
| Exponential | `--url`: 6.0.15 or later (main), GraphQL API switched on; `--input` with a summary: kernels with `exp:graphql:schema --format=summary` | against fixtures and the mock |
| `@exponentialcms/datatypes` | 1.x | type-level only |

The runtime cases ([test/runtime/cases.mjs](test/runtime/cases.mjs)) generate in each runtime the module committed in
`test/runtime/fixtures/`, run its compiled JavaScript, and fetch a description over HTTP with the runtime's own
`fetch`; `npm test` checks that the committed fixture is what the generator writes today.

## Security

- **The API key stays out of the command line**: `--api-key-env` names the environment variable that holds it (a CI
  secret), so it never shows in process lists, shell history or logs. Use a read-only key with `graphql:read` only.
- **Generation is a build step**: run it on your machine or in CI, never in a browser. The generated module holds
  no key and no content (only the content model: class and field names, descriptions, the schema hash and the
  source URL), so it is safe to commit and to ship in a browser bundle, unless your content model itself is private.
- Server text can never become code: names are checked and quoted, descriptions are escaped in comments.

Details: [docs/security.md](docs/security.md).

## Related packages

- [@exponentialcms/datatypes](https://github.com/se7enxweb/exponentialcms-datatypes): the value types the generated
  module imports, and the field value readers and serializers.
- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): the GraphQL client whose answers
  the generated types describe.
- [@exponentialcms/query](https://github.com/se7enxweb/exponentialcms-query) and
  [@exponentialcms/write](https://github.com/se7enxweb/exponentialcms-write): typed reads and writes;
  `FieldInputsByClass` is what `createContent` takes.

## Documentation

Start at **[docs/README.md](docs/README.md)**: reading paths for beginners, framework developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md) | the first hour |
| [Installation](docs/installation.md) | package managers and runtimes |
| [Configuration](docs/configuration.md) | every flag and option, exit codes |
| [API reference](docs/api-reference.md) | every export, generated from the source |
| [The command line](docs/cli.md), [The generated module](docs/generated-module.md), [Type mapping](docs/type-mapping.md), [Names](docs/naming-and-types.md), [Regenerating](docs/regenerating.md) | deep dives |
| [Authentication](docs/authentication.md), [Errors and retries](docs/errors-and-retries.md), [Caching](docs/caching.md), [SSR, SSG and the edge](docs/rendering-ssr-ssg-edge.md), [Languages](docs/i18n.md) | guides |
| [Testing](docs/testing.md), [Security](docs/security.md), [Performance](docs/performance.md) | guides |
| [Exponential background](docs/exponential-background.md) | the server this reads |
| [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md), [Glossary](docs/glossary.md) | help |
| [Upgrading](docs/upgrading.md), [Maintainers](docs/maintainers.md) | policy and development |
| [Examples](examples/README.md) | 11 runnable programs |

Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/) and
[github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md); development commands and the release checklist are in
[docs/maintainers.md](docs/maintainers.md).

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
