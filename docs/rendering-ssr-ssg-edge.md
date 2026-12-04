# SSR, SSG and the edge

**What this is.** Where the generator runs and where the generated module is used, for each rendering mode. **When to
use it.** Fitting code generation into a server-rendered, static or edge application.

Quick example: generate before the build, import the types everywhere.

```json
{ "scripts": { "prebuild": "exponential-codegen --input schema/summary.json --out src/exponential.ts --check", "build": "next build" } }
```

## The rule

The generator runs **at development and build time**, on a machine with Node.js. The generated module is **types
only** (plus three small constants and `isClass`): it costs nothing at run time and runs anywhere, servers, browsers and
edge runtimes alike.

| Mode | Generate | Use the module |
|---|---|---|
| SSR (Next.js, Nuxt, Remix, SvelteKit, Express) | in development, checked in CI | in server code and components |
| SSG (Astro, Eleventy, Gatsby) | before the build (`prebuild`), or committed | in build-time data loading |
| edge (Workers, edge functions) | never at the edge: there is no `fs`, and a key does not belong there | `isClass`, `CLASS_FIELDS` and the types work as everywhere |
| browser | never in a browser: introspection needs a key | the types and `isClass` |

## What reaches the bundle

`import type` of the interfaces is erased. Importing `isClass`, `CLASS_FIELDS`, `SCHEMA_HASH` or `LANGUAGES` adds those
values (a few kilobytes for `CLASS_FIELDS` of a large site). Import `CLASS_FIELDS` only where you need it; bundlers
tree-shake the rest.

## Static builds

A static build should not fail because the CMS is briefly down. Generate from a committed file, and run `--check`
against the site in a separate CI job that may fail without blocking a content rebuild:

```bash
npx exponential-codegen --input schema/content-classes.json --out src/exponential.ts --check
```
