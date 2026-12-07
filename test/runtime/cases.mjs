// Runtime cases of @exponentialcms/codegen: run by exponentialcms-ci's runtime matrix in Node.js, Bun, Deno and
// workerd against its echo server. The library generates in each runtime exactly the module committed in
// test/runtime/fixtures/ (scripts/runtime-fixture.mjs writes it, test/runtime-fixture.test.ts keeps it current),
// that module's compiled JavaScript runs here, and fetchDescription() talks to a real HTTP server with the runtime's
// own fetch.
/* global fetch, Response */
import { DESCRIPTION_QUERY, fetchDescription, generate, normalizeDescription, typeScriptType } from '../../dist/esm/index.js';
import { answer, expected, options, source } from './fixtures/description.mjs';
import { CLASS_FIELDS, LANGUAGES, SCHEMA_HASH, isClass } from './fixtures/exponential.js';

/** A fetch that sends the request to the echo server for real, checks what arrived, and answers the recorded answer. */
function throughEcho(base, seen) {
  return async (url, init) => {
    const response = await fetch(`${base}/api/graphql`, init);
    const { data } = await response.json();
    seen.push({ url, echo: data.echo });
    return Response.json(answer);
  };
}

export default [
  {
    name: 'generate() writes, in this runtime, exactly the committed generated module',
    async run({ assert }) {
      const description = normalizeDescription(answer);
      description.source = source;
      const code = generate(description, options);
      assert.equal(code.length, expected.length, 'the generated module has another length');
      assert.ok(code === expected, 'the generated module differs from test/runtime/fixtures/exponential.ts');
      assert.equal(typeScriptType('[Image!]!'), 'Exp.Image[]');
    },
  },
  {
    name: 'the compiled generated module runs: schema hash, languages, isClass() and the field facts',
    async run({ assert }) {
      assert.equal(SCHEMA_HASH, '0123456789ab');
      assert.deepEqual(LANGUAGES, ['eng-GB', 'ger-DE']);
      const items = [{ classIdentifier: 'folder', name: 'News' }, { classIdentifier: 'ng_article', name: 'Hello' }, null];
      assert.deepEqual(items.filter((c) => isClass(c, 'ng_article')).map((c) => c.name), ['Hello']);
      assert.equal(CLASS_FIELDS.folder.name.field, 'name_field');
      assert.equal(CLASS_FIELDS.ng_article.title.required, true);
      assert.deepEqual(CLASS_FIELDS.ng_article.kind.options, ['News', 'Opinion']);
    },
  },
  {
    name: 'fetchDescription(): the description query goes out over HTTP with the siteaccess and the key, then generates the same module',
    async run({ base, assert }) {
      const seen = [];
      const description = await fetchDescription({ url: `${base}/`, siteaccess: 'site', apiKey: 'expk_runtime_test', fetch: throughEcho(base, seen) });
      assert.equal(seen.length, 1);
      assert.equal(seen[0].url, `${base}/api/graphql`);
      assert.equal(seen[0].echo.query, DESCRIPTION_QUERY);
      assert.equal(seen[0].echo.siteaccess, 'site');
      assert.equal(seen[0].echo.authorization, 'present');
      assert.equal(description.source, `${base}/api/graphql`);
      description.source = source;
      assert.ok(generate(description, options) === expected, 'the fetched description generates another module');
    },
  },
  {
    name: 'fetchDescription() with the runtime\'s own fetch: an answer without contentClasses is refused with a TypeError',
    async run({ base, assert }) {
      await assert.rejects(() => fetchDescription({ url: base, siteaccess: 'site' }), (e) => e instanceof TypeError);
    },
  },
  {
    name: 'fetchDescription(): a 503 of the server is an error that names the endpoint and the message',
    async run({ base, assert }) {
      const unavailable = (url, init) => fetch(url, { ...init, headers: { ...init.headers, 'X-Echo-Status': '503' } });
      const error = await assert.rejects(() => fetchDescription({ url: `${base}/api/graphql`, fetch: unavailable }));
      assert.match(error.message, /\/api\/graphql: .*status 503/);
    },
  },
];
