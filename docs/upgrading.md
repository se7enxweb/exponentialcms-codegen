# Upgrading and deprecation policy

**What this is.** How `@exponentialcms/codegen` versions change, what counts as a breaking change, how long deprecated features stay,
and how to upgrade safely. **When to read it.** Before you pin a version range, and before every upgrade.

Quick example, the range most applications should use:

```json
{ "devDependencies": { "@exponentialcms/codegen": "^1.0.0" } }
```

## Versions

`@exponentialcms/codegen` follows [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`.

| Change | Version | Examples |
|---|---|---|
| a bug fix that keeps every documented behavior | patch (`1.0.1`) | a type made more precise where it was wrong, a name clash resolved |
| something new that breaks nothing | minor (`1.1.0`) | a new export, a new command flag, a new export in the generated module, a new value type mapped |
| anything that can break code that followed the documentation | major (`2.0.0`) | a removed export, a renamed flag, a changed default, a raised minimum Node version, an export of the generated module renamed or typed more narrowly for the same schema |

A version that is published is **never** changed, replaced or withdrawn. A mistake in a release is corrected by the
next release, and its notes say what was wrong.

## What is the public API

The public API is exactly what `docs/api-reference.md` lists (every export of the package entry point), with the
behavior these documents describe. Not part of it:

- files below `src/` or `dist/` imported by path (`@exponentialcms/codegen/dist/...`);
- the wording of error **messages** (the command's exit codes and the error classes are the contract);
- the exact formatting of comments in a generated module (its exports and their types are the contract);
- anything marked *internal* or *experimental* in its TSDoc.

## Deprecation

1. A feature to be removed is marked `@deprecated` in its TSDoc, with what to use instead. The API reference shows it
   and editors strike it through.
2. It stays working for **at least one minor release and at least six months**, whichever is longer.
3. It is removed only in the next **major** version, and the release notes of that version list it under *Removed*.
4. A security fix may change behavior in a patch release when keeping it would leave users exposed. The release notes
   say so plainly.

## Compatibility promises

| | Promise |
|---|---|
| Node.js | every Node.js release line that is in maintenance or active LTS when a minor version is released; dropping one is a major change |
| TypeScript | the two latest TypeScript minor versions at release time; types may use newer syntax only in a major version |
| Exponential server | the GraphQL API of Exponential 6.0 and later; the server's error codes are a stable contract on its side too |
| Module formats | ESM and CommonJS builds, both with types, for the whole 1.x line |

## How to upgrade

1. Read the `CHANGELOG.md` entries between your version and the new one.
2. Search your code for every `@deprecated` export you use (your editor marks them).
3. Upgrade in a branch, **regenerate** your module, and review its diff: a new version of the generator may write
   a different (better typed) module from the same schema. Then run your type check and tests.
4. For a major version, follow the *Upgrading from* section of its release notes step by step.

```bash
npm install @exponentialcms/codegen@latest
npx tsc --noEmit
npm test
```

## Long-term maintenance

- Pin a caret range (`^1.2.0`) and let your lock file decide the exact version; update the lock file regularly.
- Regenerate types (`@exponentialcms/codegen`) whenever `schemaHash` changes, not only on SDK upgrades.
- Keep one test that runs against a real test site (never production) to catch server-side changes the mock cannot.
- Subscribe to the repository's releases on GitHub to see security releases the day they come out.
