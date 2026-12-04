# Performance

**What this is.** What a run costs, for the site and your machine, and how the generated module affects compile time
and bundles. **When to use it.** Large content models, slow CI, or bundle budgets.

Quick example: generation is one request and one string build, so a run takes about as long as starting Node and one
round trip to the site. Measure your own:

```bash
time npx exponential-codegen --input summary.json --out src/exponential.ts
```

## On the site

One `POST` of an introspection query. The server keeps the class catalogue in a cache file per siteaccess, so it reads
no class from the database for it. The request counts against the key's rate limit (600 per minute by default), which
a build never comes close to.

## On your machine

`normalizeDescription` and `generate` are linear in the number of fields and build one string. Memory is the
module's text plus the parsed description: a few hundred kilobytes even for hundreds of classes.

## In your compiler

The interfaces are simple object types; `AnyContent` is one union. TypeScript handles unions of hundreds of members,
but narrowing over a very large `AnyContent` in hot type-level code can slow the editor. Remedies:

- use `ContentByClass['ng_article']` or the interface directly when you know the class;
- narrow early with `isClass`;
- generate per siteaccess, so a module holds only that siteaccess's classes (`ClassList[]` on the server limits them).

## In your bundle

Types cost nothing. `CLASS_FIELDS` is the only sizable value; import it only where you need it, and let the bundler
drop it elsewhere. `isClass` is one comparison.

## In CI

`--check` costs the same as a run. Run it once per pipeline, not per package of a monorepo that shares the module.
