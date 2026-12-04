# Testing with the mock

**What this is.** How to test the generator and code that uses its output without a site: an injected `fetch`, a local
mock server for the command, recorded fixtures, and type-checking generated code in tests. **When to use it.** Unit
tests, CI, and trying the package before you have a site.

Quick example, generate from a fake site in memory:

```ts
import { fetchDescription, generate } from '@exponentialcms/codegen';

const answer = { data: { siteaccess: { name: 'site', languages: ['eng-US'], schemaHash: '0123456789ab' }, contentClasses: [
  { identifier: 'note', typeName: 'note', fields: [{ identifier: 'body', fieldName: 'body', datatype: 'eztext', graphqlType: 'String' }] },
] } };
const fetched = await fetchDescription({ url: 'https://test.invalid', fetch: async () => new Response(JSON.stringify(answer)) });
console.log(generate(fetched).includes('export interface note'));
```

## The mock of the examples

[`examples/_mock/site.ts`](../examples/_mock/site.ts) answers like a site with demo classes (`folder`, `ng_article`,
`image`). Copy it into your tests.

| Export | Use |
|---|---|
| `CONTENT_CLASSES` | a full `contentClasses` answer: three classes, every kind of field (rich text, image, selection with options, relation list, integer, an unmapped datatype) |
| `SUMMARY` | the same classes as a summary of `exp:graphql:schema --format=summary` |
| `mockFetch(options)` | a fetch for `fetchDescription({ fetch })`; records `requests` |
| `startMockServer(options)` | a real HTTP server on `127.0.0.1` for the command, which uses the global fetch; `url`, `requests`, `close()` |
| options | `answer` (another body), `status`, `text` (a body that is not JSON), `requireKey` (default `true`: refuse without `Bearer expk_...` with `INTROSPECTION_DISABLED`) |

## Simulating failures

| To test | Mock options |
|---|---|
| no key | `mockFetch()` and no `apiKey` |
| an old kernel | `{ requireKey: false, answer: { errors: [{ message: '...', extensions: { code: 'VALIDATION' } }] } }` |
| the API off | `{ requireKey: false, status: 404, answer: { errors: [{ message: '...', extensions: { code: 'DISABLED' } }] } }` |
| a proxy error page | `{ text: '<html>Bad gateway</html>', status: 502 }` |
| a network failure | `fetch: () => Promise.reject(new TypeError('fetch failed'))` |
| a schema change | a `structuredClone` of `CONTENT_CLASSES` with another `schemaHash` and fields |

## Testing the command

Run the built `dist/esm/cli.js` with `child_process.spawn` against `startMockServer()`, and assert the exit code,
standard error and the written file. `examples/_mock/cli.ts` has a `runCli(args, env)` helper; examples 03 to 05 use it.

## Type-checking generated code in tests

The strongest test of generated types is compiling code that uses them. The package's own tests and example 09 do it
in memory with the TypeScript compiler API and a small stand-in of `@exponentialcms/datatypes`:

```ts
import ts from 'typescript';

function typeErrors(files: Record<string, string>, entry: string): string[] {
  const options: ts.CompilerOptions = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, types: [] };
  const host = ts.createCompilerHost(options);
  const read = host.readFile.bind(host);
  host.fileExists = (name) => name in files || ts.sys.fileExists(name);
  host.readFile = (name) => files[name] ?? read(name);
  host.getSourceFile = (name, version) => {
    const text = files[name] ?? ts.sys.readFile(name);
    return text === undefined ? undefined : ts.createSourceFile(name, text, version);
  };
  return ts.getPreEmitDiagnostics(ts.createProgram([entry], options, host)).map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' '));
}
```

## Fixtures from a real site

Record the answer of `DESCRIPTION_QUERY` from a test site once (example 11) and commit it as a fixture. Refresh it
when the test site's schema changes. Never record from production with a key you would then commit.

## Limits of the mock

- It does not build a schema: it answers what you give it. A real kernel decides names, types and order.
- It knows no rate limits, policies or siteaccess limits of keys.
