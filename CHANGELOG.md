# Changelog

## Unreleased

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

- Added: runtime cases (test/runtime/cases.mjs) run in CI in Node.js, Bun, Deno and workerd (Cloudflare Workers,
  through Miniflare): each runtime generates the module committed in test/runtime/fixtures/ and must write it
  byte for byte, runs its compiled JavaScript (`isClass`, `CLASS_FIELDS`, `SCHEMA_HASH`, `LANGUAGES`), and fetches a
  description over HTTP from an echo server with its own `fetch`. `scripts/runtime-fixture.mjs` writes the fixture;
  `npm test` fails when it is not what the generator writes today.
- Updated: the README follows the shared structure (install, quick start, API reference, configuration, errors,
  runtime compatibility, security, related packages, documentation, contributing) and names what Exponential needs:
  6.0.15 or later (main) for `--url`.
- Updated: CI fails on a failing release gate (gates-blocking), now that the package passes every gate.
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
