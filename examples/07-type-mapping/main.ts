// How a GraphQL type reference becomes a TypeScript type.
import assert from 'node:assert/strict';
import { typeScriptType } from '@exponentialcms/codegen';
import { show } from '../_mock/site.js';

const table: [string | null, string][] = [
  ['String', 'string | null'],
  ['String!', 'string'],
  ['ID!', 'string'],
  ['Int', 'number | null'],
  ['Float!', 'number'],
  ['Boolean', 'boolean | null'],
  ['Image', 'Exp.Image | null'],
  ['RichText', 'Exp.RichText | null'],
  ['[SelectionOption!]!', 'Exp.SelectionOption[]'],
  ['[String]', '(string | null)[] | null'],
  ['[[Int!]!]!', 'number[][]'],
  ['Content', 'AnyContent | null'],
  ['[Content!]!', 'AnyContent[]'],
  ['Layout', 'unknown | null'],
  [null, 'string | null'],
];
for (const [graphql, expected] of table) {
  assert.equal(typeScriptType(graphql), expected, String(graphql));
}
show(table.map(([g, t]) => `${String(g).padEnd(22)} ${t}`).join('\n'));

// the second and third arguments: the name used for Content, and the namespace of the value types
assert.equal(typeScriptType('[Content!]!', 'ArticleOrPage'), 'ArticleOrPage[]');
assert.equal(typeScriptType('Image!', 'AnyContent', 'Values'), 'Values.Image');
