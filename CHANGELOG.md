# Changelog

## Unreleased

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

- Updated: The license expression is `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`, in that order everywhere.
  LICENSING.md explains the choice, the texts are in the root (LICENSE-*) and in LICENSES/ with REUSE.toml, so
  GitHub and npm both detect the licenses.
- Added: CONTRIBUTING.md, and the release workflow: a tag `v<version>` on main publishes the package to npm with
  provenance after the release gates (metadata, license, docs, npm pack contents, publint, Are the types wrong?).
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
