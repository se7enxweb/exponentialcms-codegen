// What fails, and how: refusals of the site, answers that are not JSON, input that is not a description.
import assert from 'node:assert/strict';
import { fetchDescription, normalizeDescription, typeScriptType } from '@exponentialcms/codegen';
import { mockFetch, show } from '../_mock/site.js';

const url = 'https://www.example.com';

// 1. no key: the schema is for signed-in requests (the message carries a hint)
await assert.rejects(fetchDescription({ url, fetch: mockFetch().fetch }), (error: Error) => {
  show(error.message);
  return /INTROSPECTION_DISABLED .*\(sign in with an API key that has graphql:read: --api-key-env\)$/.test(error.message);
});

// 2. a kernel without contentClasses answers VALIDATION: use the summary instead
const old = mockFetch({ requireKey: false, answer: { errors: [{ message: 'Cannot query field "contentClasses" on type "Query".', extensions: { code: 'VALIDATION' } }] } });
await assert.rejects(fetchDescription({ url, fetch: old.fetch }), /use --input with exp:graphql:schema --format=summary/);

// 3. the API is off in that siteaccess (HTTP 404 with DISABLED)
const off = mockFetch({ requireKey: false, status: 404, answer: { errors: [{ message: 'The GraphQL API is not enabled.', extensions: { code: 'DISABLED' } }] } });
await assert.rejects(fetchDescription({ url, fetch: off.fetch }), /api\/graphql: DISABLED The GraphQL API is not enabled\./);

// 4. not JSON: a proxy's error page, a login page, a wrong URL
const html = mockFetch({ text: '<html>Bad gateway</html>', status: 502 });
await assert.rejects(fetchDescription({ url, fetch: html.fetch }), /answered 502 without JSON/);

// 5. a network failure is passed through as the runtime's error
await assert.rejects(fetchDescription({ url, fetch: () => Promise.reject(new TypeError('fetch failed')) }), /fetch failed/);

// 6. input that is not a description: TypeError with what is missing
assert.throws(() => normalizeDescription('text'), /The description is not an object/);
assert.throws(() => normalizeDescription({ data: {} }), /has no contentClasses \(or classes\)/);
assert.throws(() => normalizeDescription({ classes: [{ type: 'x' }] }), /class 0: identifier is missing/);
assert.throws(() => normalizeDescription({ classes: [{ identifier: 'a', type: 'a', fields: [{ attribute: 'b', field: 'b' }] }] }), /b: datatype is missing/);

// 7. a GraphQL type reference that does not parse
assert.throws(() => typeScriptType('[String'), TypeError);
