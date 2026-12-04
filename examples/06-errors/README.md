# 06: Errors

**Shows:** every failure of `fetchDescription()`, `normalizeDescription()` and `typeScriptType()`.

```bash
npm run build && npm run examples -- 06
```

| Failure | Error | Message contains |
|---|---|---|
| no key, `Introspection=signed-in` | `Error` | `INTROSPECTION_DISABLED ... (sign in with an API key that has graphql:read: --api-key-env)` |
| kernel without `contentClasses` | `Error` | `VALIDATION ... (the site's kernel has no contentClasses yet: use --input ...)` |
| any other GraphQL error (`DISABLED`, `RATE_LIMITED` ...) | `Error` | `<endpoint>: <CODE> <message>` |
| the answer is not JSON | `Error` | `<endpoint> answered <status> without JSON` |
| the network | the runtime's error (`TypeError: fetch failed`) | |
| the input is not a description | `TypeError` | what is missing, and where |
| a GraphQL type that does not parse | `TypeError` | `Not a GraphQL type: ...` |

The generator does not retry. The command line prints `exponential-codegen: <message>` and exits 2. See
[docs/errors-and-retries.md](../../docs/errors-and-retries.md).
