// Type names that are not valid, clash, or are taken; the banner and the datatypes module options.
import assert from 'node:assert/strict';
import { generate, type SchemaDescription } from '@exponentialcms/codegen';
import { show } from '../_mock/site.js';

const description: SchemaDescription = {
  classes: [
    { identifier: 'blog-post', typeName: 'blog-post', fields: [{ identifier: 'my-field', fieldName: 'my-field', datatype: 'ezstring', graphqlType: 'String' }] },
    { identifier: 'blog_post', typeName: 'blog-post', fields: [] },     // the same name after cleaning
    { identifier: 'class', typeName: 'class', fields: [] },             // a reserved word
    { identifier: 'any', typeName: 'AnyContent', fields: [] },          // one of the module's own exports
  ],
  schemaHash: 'abcdefabcdef',
  siteaccess: 'site\nexport const injected = 1;',                        // a value from outside: stays in its comment
};

const code = generate(description, { banner: 'Types of the demo site', datatypesModule: '@acme/values' });
show(code.split('\n').slice(0, 3).join('\n'));
assert.match(code, /^\/\/ Types of the demo site, siteaccess site export const injected = 1;, schema abcdefabcdef\./);
assert.doesNotMatch(code, /^export const injected/m);
assert.match(code, /import type \* as Exp from "@acme\/values";/);
assert.match(code, /export interface Content_blog_post extends/);
assert.match(code, /export interface Content_blog_post_2 extends/);
assert.match(code, /export interface Content_class extends/);
assert.match(code, /export interface Content_AnyContent extends/);
assert.match(code, / {2}"my-field": string \| null;/, 'a field name that is not an identifier is quoted');
assert.match(code, / {2}"blog-post": Content_blog_post;/, 'class identifiers are quoted where needed');
assert.match(code, /__typename\?: "blog-post";/, 'the schema name stays the __typename');
// without a siteaccess and languages, there is no LANGUAGES export
assert.doesNotMatch(code, /export const LANGUAGES/);
