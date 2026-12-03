import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { fetchDescription, generate, normalizeDescription, typeScriptType } from '../src/index.js';

const fixture = async (name: string): Promise<unknown> => JSON.parse(await readFile(new URL(`../../test/fixtures/${name}`, import.meta.url), 'utf8'));

/** The syntax errors of a generated module (transpiled alone). */
function syntaxErrors(code: string): string[] {
  const result = ts.transpileModule(code, { reportDiagnostics: true, compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  return (result.diagnostics ?? []).map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
}

test('GraphQL type references become TypeScript types', () => {
  assert.equal(typeScriptType('String'), 'string | null');
  assert.equal(typeScriptType('Int!'), 'number');
  assert.equal(typeScriptType('[SelectionOption!]!'), 'Exp.SelectionOption[]');
  assert.equal(typeScriptType('[String]'), '(string | null)[] | null');
  assert.equal(typeScriptType('[Content!]!'), 'AnyContent[]');
  assert.equal(typeScriptType('Content'), 'AnyContent | null');
  assert.equal(typeScriptType('Image'), 'Exp.Image | null');
  assert.equal(typeScriptType('Layout'), 'unknown | null', 'a type of an extension the SDK does not know');
  assert.equal(typeScriptType(null), 'string | null');
  assert.throws(() => typeScriptType('[String'), TypeError);
});

test('an interface per class, the class map, the field facts and the mutation inputs', async () => {
  const description = normalizeDescription(await fixture('content-classes.json'));
  assert.equal(description.schemaHash, '0123456789ab');
  assert.equal(description.siteaccess, 'site');
  const code = generate(description);
  assert.deepEqual(syntaxErrors(code), []);
  assert.match(code, /schema 0123456789ab\./);
  assert.match(code, /import type \* as Exp from "@exponentialcms\/datatypes";/);
  assert.match(code, /export const SCHEMA_HASH = "0123456789ab";/);
  assert.match(code, /export const LANGUAGES = \["eng-GB","ger-DE"\] as const;/);
  assert.match(code, /export interface folder extends Exp\.ContentBase \{\n {2}__typename\?: "folder";\n {2}classIdentifier: "folder";/);
  assert.match(code, / {2}name_field: string \| null;/);
  assert.match(code, / {2}short_description: Exp\.RichText \| null;/);
  assert.match(code, / {2}kind: Exp\.SelectionOption\[\];/);
  assert.match(code, / {2}related: AnyContent\[\];/);
  assert.match(code, / {2}tags: Exp\.Tag\[\];/);
  assert.match(code, / {2}layout: unknown \| null;/);
  assert.match(code, /A news article \*\\\/ with a comment end/, 'a comment end in a description is escaped');
  assert.match(code, /export interface Content_class extends/, 'a reserved word is not a type name');
  assert.match(code, /export type AnyContent = folder \| ng_article \| Content_class;/);
  assert.match(code, / {2}ng_article: ng_article;/);
  assert.match(code, / {4}kind: \{ field: "kind", datatype: "ezselection", required: false, translatable: true, options: \["News","Opinion"\] \},/);
  assert.match(code, / {4}title: Exp\.FieldValueInputs\["ezstring"\];/, 'a required field is required when creating');
  assert.match(code, / {4}rating\?: Exp\.FieldValueInputs\["ezinteger"\];/);
  assert.match(code, / {4}custom\?: string;/, 'a datatype without a format of its own takes its text');
  const inputs = code.slice(code.indexOf('export interface FieldInputsByClass'));
  assert.doesNotMatch(inputs, / {4}image\??: /, 'a file is an upload, not a value');
});

test('the summary of exp:graphql:schema is read too', async () => {
  const description = normalizeDescription(await fixture('summary.json'));
  assert.equal(description.schemaHash, 'fedcba987654');
  assert.equal(description.classes[0]?.typeName, 'ImageContent');
  assert.equal(description.classes[0]?.fields[0]?.fieldName, 'nameField');
  const code = generate(description, { datatypesModule: './datatypes.js' });
  assert.deepEqual(syntaxErrors(code), []);
  assert.match(code, /export interface ImageContent extends Exp\.ContentBase/);
  assert.match(code, / {2}nameField: string \| null;/, 'without graphqlType a field is its text');
  assert.match(code, /from "\.\/datatypes\.js"/);
});

test('fetchDescription asks the site with the key and the siteaccess', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const body = await fixture('content-classes.json');
  const description = await fetchDescription({
    url: 'https://example.com/',
    siteaccess: 'site',
    apiKey: 'expk_1_x',
    fetch: async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify(body), { status: 200 });
    },
  });
  assert.equal(calls[0]?.url, 'https://example.com/api/graphql');
  const headers = calls[0]?.init.headers as Record<string, string>;
  assert.equal(headers['Authorization'], 'Bearer expk_1_x');
  assert.equal(headers['X-Siteaccess'], 'site');
  assert.equal(description.classes.length, 3);
  assert.equal(description.source, 'https://example.com/api/graphql');

  await assert.rejects(
    fetchDescription({
      url: 'https://example.com',
      fetch: async () => new Response(JSON.stringify({ errors: [{ message: 'no', extensions: { code: 'INTROSPECTION_DISABLED' } }] }), { status: 200 }),
    }),
    /graphql:read/,
  );
});

/** The type errors of a generated module against a stand-in of @exponentialcms/datatypes. */
function typeErrors(code: string): string[] {
  const files: Record<string, string> = {
    '/gen.ts': code,
    '/datatypes.ts': `
      export interface Location { id: number }
      export interface ContentBase { id: number; name: string; classIdentifier: string; location: Location | null }
      export interface RichText { html: string | null }
      export interface Image { url: string | null }
      export interface SelectionOption { id: number; name: string | null }
      export interface Tag { id: number; keyword: string }
      export interface FieldValueInputs { ezstring: string; ezinteger: number | bigint; ezxmltext: string; ezselection: string | string[];
        ezobjectrelationlist: number[] }
    `,
    '/use.ts': `
      import { isClass, type AnyContent, type FieldInputsByClass } from './gen';
      declare const c: AnyContent;
      if (isClass(c, 'ng_article')) { const t: string | null = c.title; void t; }
      const input: FieldInputsByClass['ng_article'] = { title: 'x', kind: ['News'], related: [1] };
      void input;
    `,
  };
  const options: ts.CompilerOptions = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, types: [] };
  const host = ts.createCompilerHost(options);
  const read = host.readFile.bind(host);
  host.fileExists = (name) => name in files || ts.sys.fileExists(name);
  host.readFile = (name) => files[name] ?? read(name);
  host.getSourceFile = (name, version) => {
    const text = files[name] ?? ts.sys.readFile(name);
    return text === undefined ? undefined : ts.createSourceFile(name, text, version);
  };
  const program = ts.createProgram(['/gen.ts', '/use.ts'], options, host);
  return ts.getPreEmitDiagnostics(program).map((d) => `${d.file?.fileName ?? ''}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`);
}

test('the generated module type-checks and narrows by class', async () => {
  const code = generate(normalizeDescription(await fixture('content-classes.json')), { datatypesModule: './datatypes' });
  assert.deepEqual(typeErrors(code), []);
  assert.notDeepEqual(typeErrors(code + "\nexport const wrong: number = 'x';\n"), [], 'the check finds errors');
});

test('names that clash or are taken stay valid, and server values stay in their comment', () => {
  const code = generate({
    classes: [
      { identifier: 'a', typeName: 'my-type', fields: [] },
      { identifier: 'b', typeName: 'my-type', fields: [] },
      { identifier: 'c', typeName: 'Exp', fields: [] },
      { identifier: 'd', typeName: 'FieldInputsByClass', fields: [] },
    ],
    siteaccess: 'site\nexport const pwn = 1;',
  });
  assert.deepEqual(syntaxErrors(code), []);
  assert.match(code, /export interface Content_my_type extends/);
  assert.match(code, /export interface Content_my_type_2 extends/);
  assert.match(code, /export interface Content_Exp extends/);
  assert.match(code, /export interface Content_FieldInputsByClass extends/);
  assert.doesNotMatch(code, /^export const pwn/m);
});
