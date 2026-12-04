# Documentation of @exponentialcms/codegen

**What this is.** The map of every page about `@exponentialcms/codegen`, the generator of TypeScript types for the
content classes of an Exponential siteaccess, with reading paths for each kind of reader. **When to use it.** Start
here.

Quick example:

```bash
EXPONENTIAL_API_KEY=expk_... npx exponential-codegen --url https://www.example.com --siteaccess site --out src/exponential.ts
```

## Start here

| You are | Read, in this order |
|---|---|
| **new to Exponential or to this package** | [getting-started.md](getting-started.md), [exponential-background.md](exponential-background.md), [generated-module.md](generated-module.md), [examples 01 to 04](../examples/README.md), [glossary.md](glossary.md) |
| **a framework developer** wiring types into an app | [generated-module.md](generated-module.md), [type-mapping.md](type-mapping.md), [naming-and-types.md](naming-and-types.md), [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md), [testing.md](testing.md) |
| **operations** (CI, keys, the CMS side) | [cli.md](cli.md), [authentication.md](authentication.md), [regenerating.md](regenerating.md), [security.md](security.md), [troubleshooting.md](troubleshooting.md) |
| **a maintainer** of this package | [maintainers.md](maintainers.md), [api-reference.md](api-reference.md), [upgrading.md](upgrading.md), [testing.md](testing.md) |

## All pages

### Guides

| Page | What it covers |
|---|---|
| [getting-started.md](getting-started.md) | the first hour, step by step |
| [installation.md](installation.md) | npm, pnpm, Yarn, Bun, Deno; runtimes; before the npm release |
| [configuration.md](configuration.md) | every flag and option, with type, default and example; exit codes |
| [authentication.md](authentication.md) | why a key, which key, passing it safely, without a key |
| [errors-and-retries.md](errors-and-retries.md) | every error, hints, adding retries and timeouts |
| [caching.md](caching.md) | the module as a cache, the schema hash |
| [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) | where generation runs, where the module is used |
| [i18n.md](i18n.md) | languages in the module |
| [testing.md](testing.md) | the mock, fixtures, compiling generated code |
| [security.md](security.md) | keys, what the module contains, injection guards |
| [performance.md](performance.md) | cost of a run, compile time, bundles |

### Deep dives

| Page | What it covers |
|---|---|
| [cli.md](cli.md) | the command step by step, combinations, scripts, CI, offline builds |
| [generated-module.md](generated-module.md) | every export of a generated module |
| [type-mapping.md](type-mapping.md) | GraphQL types and datatypes to TypeScript |
| [naming-and-types.md](naming-and-types.md) | where names come from, when they change |
| [regenerating.md](regenerating.md) | the schema hash, strategies, long-term maintenance |

### Reference

| Page | What it covers |
|---|---|
| [api-reference.md](api-reference.md) | every export, generated from the source's TSDoc |
| [exponential-background.md](exponential-background.md) | the server: end point, keys, siteaccesses, content model, datatypes, cache tags, events, webhooks |
| [glossary.md](glossary.md) | the terms these pages use |
| [troubleshooting.md](troubleshooting.md) | symptom, cause, fix |
| [faq.md](faq.md) | short answers |
| [upgrading.md](upgrading.md) | versions, deprecation policy, upgrading |
| [maintainers.md](maintainers.md) | architecture, build, CI, adding types, releasing |

## Conventions of these pages

- Every TypeScript block is compiled in CI against the built package. Blocks that import `./exponential.js` compile
  against a module generated from the demo classes of the examples (`folder`, `ng_article`, `image`).
- Keys are written `expk_...`; never paste a real key into an issue or a document.
