# Changelog

## 1.0.0 (not released yet)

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
