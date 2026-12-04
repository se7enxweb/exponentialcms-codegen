# Troubleshooting

**What this is.** Symptoms, causes and fixes for everything that commonly goes wrong with `@exponentialcms/codegen`.
**When to use it.** A run fails, or the generated types do not look right.

Quick example, the first thing to try: does the site answer at all, and with which hash?

```bash
curl -s https://www.example.com/api/graphql -H 'Content-Type: application/json' -H 'X-Siteaccess: site' \
     -d '{"query":"{ siteaccess { name languages schemaHash } }"}'
```

## Running the command

| Symptom | Cause | Fix |
|---|---|---|
| prints the usage and exits 2 | neither `--url` nor `--input` | give one |
| `--check needs --out` | `--check` alone | add `--out` |
| `exponential-codegen: Unknown option '--x'` | a typo, or a flag of another tool | see [cli.md](cli.md) |
| `exponential-codegen: ENOENT ... summary.json` | the `--input` file does not exist | check the path (relative to the working directory) |
| `command not found` | not installed, or run outside the project | `npx exponential-codegen`, or install it |

## Asking the site

| Symptom | Cause | Fix |
|---|---|---|
| `INTROSPECTION_DISABLED ... (sign in with an API key ...)` | no key, or the variable is empty | export the key; check `--api-key-env` names the right variable |
| still `INTROSPECTION_DISABLED` with a key | `Apache` drops `Authorization` (PHP-FPM without `CGIPassAuth On`), or `Introspection=disabled` | ask the administrators; use `--input` meanwhile |
| `VALIDATION Cannot query field "contentClasses"` | the kernel is older than 6.0.15 (2026-12-03) | upgrade, or `--input` with a summary |
| `DISABLED` | the API is off in that siteaccess | `exp:graphql:enable --siteaccess=<name> --apply` |
| `FORBIDDEN` / 401 | the key is revoked, lacks `graphql:read`, or is limited to other siteaccesses | check the key |
| `answered 404 without JSON` | the URL does not reach Exponential (a front end's own route, a typo) | try the `curl` above; pass the site or `/api/graphql` |
| `answered 502 without JSON` | a proxy or the site is down | retry later ([errors-and-retries.md](errors-and-retries.md)) |
| `fetch failed` | DNS, TLS, firewall | `curl -v`; for a private CA set `NODE_EXTRA_CA_CERTS` |
| hangs | the site does not answer; no timeout in the generator | your CI step timeout; or the library with `AbortSignal.timeout` |

## The generated types

| Symptom | Cause | Fix |
|---|---|---|
| every field is `string \| null` | generated from a summary (no GraphQL types) | generate from the site or a recorded `contentClasses` answer |
| a field is `unknown \| null` | its type comes from a schema extension the SDK has no value type for | narrow it yourself ([type-mapping.md](type-mapping.md#unknown-fields)) |
| a field is `string \| null` though it is structured | the datatype has no GraphQL mapping (`mapped: false`): the field is its text | read it as text |
| an interface is called `Content_...` | the type name is reserved, taken, or not an identifier | see [naming-and-types.md](naming-and-types.md) |
| a property is `name_field` instead of `name` | the server renames attributes named like `Content` fields | that is the field name in queries too |
| `Cannot find module '@exponentialcms/datatypes'` | the value types are not installed | `npm install @exponentialcms/datatypes`, or `--datatypes` |
| a class is missing | not in the schema of that siteaccess (`ClassList[]`, `ExcludedClassList[]`; user classes are excluded by default) | check the server settings and the siteaccess |
| a field is missing | hidden (`HiddenFieldList[]`, `HiddenDatatypeList[]`) | as above |
| `isClass` is always false | the query did not ask for `classIdentifier` | add it to the query |
| `LANGUAGES` is missing | generated from a summary | generate from the site |

## `--check`

| Symptom | Cause | Fix |
|---|---|---|
| fails though nobody changed a class | a formatter rewrote the module; a different generator version; another siteaccess; a server setting changed the hash | exclude the file from formatters; regenerate after upgrades; check `--siteaccess` |
| fails only in CI | CI checks another site (staging vs production) or the secret is missing in that job | align `--url`; check the secret |
| exit 1 on line endings | a git setting converts line endings of the file | mark it `-text` or `eol=lf` in `.gitattributes` |

## Getting help

Collect the command line (without the key), the generator version, the output on standard error, and the server's
`exp:graphql:status --siteaccess=<name>`.
