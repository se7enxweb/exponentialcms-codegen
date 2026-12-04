# 03: The command line, against a site

**Shows:** `exponential-codegen --url --siteaccess --api-key-env --out`, the `wrote ...` line, the default
`EXPONENTIAL_API_KEY`, and the refusal without a key.

```bash
npm run build && npm run examples -- 03
```

In your project:

```bash
EXPONENTIAL_API_KEY=expk_... npx exponential-codegen --url https://www.example.com --siteaccess site --out src/exponential.ts
```

The example starts a local HTTP server that answers like a site (the command uses the global `fetch`, so it needs a
real address). The output directory is created when missing.
