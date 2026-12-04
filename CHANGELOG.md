# Changelog

## 1.0.0 (not released yet)

- Added: `--openapi <url|file>` and `generateFromOpenApi()`: a self-contained module from the OpenAPI 3.1 document an
  Exponential site serves (`/api/openapi.json`): every component schema as a type, the `Content` union, the class map,
  and a typed REST client (`createContentApi`, one method per operation, problem errors, schema drift callback);
  `--types-only` for the value types alone.
- Added: `--sdl <url|file>`, `generateFromSdl()` and `parseSdl()`: types and typed GraphQL documents per class from the
  GraphQL schema (`/api/graphql/schema.graphql`), without a GraphQL library; the hash from `X-GraphQL-Schema` or the
  `.sha` file of `exp:graphql:schema:export`.
- Updated: The package builds itself when it is installed from its GitHub repository (`prepare`), checked in CI by
  installing it as a git dependency (`npm run test:install`).
- Updated: documentation: guides (getting started, installation, configuration of every flag and option,
  authentication, errors and retries, caching, SSR/SSG/edge, languages, testing, security, performance,
  troubleshooting, FAQ, upgrading, maintainers, glossary, the Exponential background), deep dives on the command, the
  generated module, type mapping, names and regenerating, an API reference generated from TSDoc with an example for
  every export, and 11 runnable examples against a mock site; CI type-checks every code block of the documentation
  and runs the examples.
- Added: `exponential-codegen` and `generate()`: an interface per content class, `AnyContent`, `ContentByClass`,
  `isClass()`, `CLASS_FIELDS`, `FieldInputsByClass`, `SCHEMA_HASH`, `LANGUAGES`, from the root query
  `contentClasses` or the summary of `exp:graphql:schema --format=summary`; `--check` for CI.
