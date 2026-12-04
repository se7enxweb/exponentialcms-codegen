# 05: `--check` in CI, and exit codes

**Shows:** `--check`, `--help`, and every exit code of `exponential-codegen`.

```bash
npm run build && npm run examples -- 05
```

| Exit | When |
|---|---|
| 0 | written; or `--check` and the file is current; or `--help` |
| 1 | `--check` and the file differs from what the schema gives (the file is not changed) |
| 2 | usage: neither `--url` nor `--input`, `--check` without `--out`, an unknown flag; or any failure (network, refusal, bad input) |

A CI step:

```yaml
- run: npx exponential-codegen --url "$EXPONENTIAL_URL" --siteaccess site --out src/exponential.ts --check
  env:
    EXPONENTIAL_API_KEY: ${{ secrets.EXPONENTIAL_API_KEY }}
```
