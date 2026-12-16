# @exponentialcms/codegen

[![CI](https://github.com/se7enxweb/exponentialcms-codegen/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-codegen/actions/workflows/ci.yml) [![License: GPL-2.0-or-later OR LGPL-2.1-or-later OR MIT](https://img.shields.io/badge/license-GPL--2.0--or--later%20OR%20LGPL--2.1--or--later%20OR%20MIT-blue)](LICENSE) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

Generates TypeScript from the contract an [Exponential](https://github.com/se7enxweb/exponential) siteaccess serves:
its OpenAPI 3.1 document, its GraphQL schema (SDL), or the `contentClasses` of its GraphQL API. The server owns the
contract; this package never defines a content shape itself. From `contentClasses`: one interface per class, the union and map of classes, a type guard, the facts of
every field, and the typed field inputs of mutations. A command and a library, no runtime dependencies.

> Status: 1.0.0, not published to npm yet (see [installation](docs/installation.md)).

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

## 30-second quick start

```bash
npm install --save-dev @exponentialcms/codegen
npm install @exponentialcms/datatypes          # the value types the generated module imports

EXPONENTIAL_API_KEY=expk_... npx exponential-codegen --url https://www.example.com --siteaccess site --out src/exponential.ts
# wrote src/exponential.ts: 88 classes, schema 50c68965a5da
```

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
- **A library** (`fetchDescription`, `normalizeDescription`, `generate`, `typeScriptType`, `DESCRIPTION_QUERY`) for
  build tools of your own.

## Compatibility

| | Supported | Tested in CI |
|---|---|---|
| Node.js (command and library) | 20, 22, 24 | yes |
| Bun, Deno (library) | current | no |
| TypeScript (generated modules) | 5.x, `strict` | yes (examples and tests compile generated code) |
| Exponential | `--url`: 6.0.15 (2026-12-03) and later; `--input` with a summary: kernels with `exp:graphql:schema --format=summary` | against fixtures and the mock |
| `@exponentialcms/datatypes` | 1.x | type-level only |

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

## Development

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples
```

See [docs/maintainers.md](docs/maintainers.md).

## License

Available under the GNU General Public License v2.0 or later, the GNU Lesser General Public License v2.1
or later, or the MIT License, at your choice: `(GPL-2.0-or-later OR LGPL-2.1-or-later OR MIT)`.
Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSE](LICENSE), [LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later),
[LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and [LICENSE-MIT](LICENSE-MIT).
