// The query the generator sends, for tools of your own (another client, a cache, a recorded fixture).
import assert from 'node:assert/strict';
import { DESCRIPTION_QUERY, generate, normalizeDescription } from '@exponentialcms/codegen';
import { mockFetch, show } from '../_mock/site.js';

show(DESCRIPTION_QUERY);
assert.match(DESCRIPTION_QUERY, /^query ExponentialCodegen \{/);
assert.match(DESCRIPTION_QUERY, /siteaccess \{ name languages schemaHash \}/);
assert.match(DESCRIPTION_QUERY, /fields \{ identifier fieldName name description datatype graphqlType mapped required translatable searchable options \{ id name \} \}/);

// send it with any GraphQL client, save the answer as a fixture, generate from it later
const site = mockFetch();
const response = await site.fetch('https://www.example.com/api/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer expk_1_example' },
  body: JSON.stringify({ query: DESCRIPTION_QUERY }),
});
const fixture: unknown = await response.json();
const code = generate(normalizeDescription(fixture));
assert.match(code, /export interface image extends Exp\.ContentBase/);
