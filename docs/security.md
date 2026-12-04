# Security

**What this is.** The security model of the generator: keys, what the generated code may contain, and why server
values cannot inject code. **When to use it.** Before using it in CI, and in reviews of generation set-ups.

Quick example, the safe way to pass a key:

```bash
# the key is in the environment (a CI secret), the command gets only the variable's name
npx exponential-codegen --url "$EXPONENTIAL_URL" --api-key-env EXPONENTIAL_API_KEY --out src/exponential.ts
```

## Keys

- The command never takes the key as a flag value: `--api-key-env` names a variable. A key on a command line would
  appear in process lists, shell history and CI logs.
- Use a dedicated read-only user and a key with only `graphql:read`, limited to the siteaccesses you generate for.
- The key is sent only to the `--url` you give, in `Authorization: Bearer`. Use `https:`.
- In CI, expose the secret only to the job that generates or checks; not to pull requests from forks.

## What the generated module contains

Class and field identifiers, type names, datatypes, the class and attribute names and descriptions of the class
definitions, selection option names, the siteaccess name, its languages, the schema hash and the source URL (the
end point you gave, or the input path). **No key, no content, no user data.** Still, it reveals your content model:
treat it like source code (fine in a private repository; think twice before publishing it with a public site).

## Values from the server cannot become code

The generator writes text it received from a server into a TypeScript file. It guards every path:

| Value | Guard |
|---|---|
| type names | only identifiers become interface names; anything else becomes `Content_<cleaned>`; reserved words and the module's own names are renamed |
| field names, class identifiers | written as identifiers only when they are identifiers, else as JSON strings (`"my-field"`) |
| string literals (`__typename`, `classIdentifier`, datatypes, option names, the hash, languages) | written with `JSON.stringify` |
| names and descriptions in doc comments | comment ends `*/` escaped, line breaks replaced by spaces |
| the banner (source, siteaccess, hash) | line breaks replaced by spaces: one comment line |
| selection option names in `FieldInputsByClass` comments | comment ends removed |
| GraphQL type references | parsed; anything that is not a valid reference throws |

The package's tests include a siteaccess name with a line break and an `export` statement, which stays inside the
comment.

## The datatypes module

`--datatypes` is written into an `import type` with `JSON.stringify`. Only use module names you control: the import
decides where the types come from.

## Supply chain

The package has no runtime dependencies. The generated module imports only types (`import type`), so it adds no code
from `@exponentialcms/datatypes` to your bundle.

## Reporting a vulnerability

Report security problems privately to the maintainers (the repository's security policy on GitHub, or
info@se7enx.com), not in a public issue.
