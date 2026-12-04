// Use the generated module: narrow by class, pick fields for a query, type mutation inputs, read field facts.
// The generated code and code that uses it are compiled here with TypeScript, like your project would.
import assert from 'node:assert/strict';
import ts from 'typescript';
import { generate, normalizeDescription } from '@exponentialcms/codegen';
import { CONTENT_CLASSES, show } from '../_mock/site.js';
import { DATATYPES_STUB } from '../_mock/datatypes-stub.js';

const generated = generate(normalizeDescription(CONTENT_CLASSES), { datatypesModule: './datatypes' });

const usage = `
import { CLASS_FIELDS, isClass, LANGUAGES, SCHEMA_HASH, type AnyContent, type ClassIdentifier, type ContentByClass, type FieldInputsByClass, type ng_article } from './exponential';

// a query's answer is a Pick of the interface: only the fields you asked for
type Teaser = Pick<ng_article, 'name' | 'url' | 'title' | 'image'>;
declare const teaser: Teaser;
const title: string | null = teaser.title;

// narrow a list of mixed content by class
declare const children: AnyContent[];
for (const child of children) {
  if (isClass(child, 'ng_article')) {
    const minutes: number | null = child.reading_time;
    void minutes;
  } else if (isClass(child, 'folder')) {
    const summary: string | null | undefined = child.short_description?.html;
    void summary;
  }
}

// the inputs of createContent: required fields are required, files are left out
const input: FieldInputsByClass['ng_article'] = { title: 'Ten minutes of mobility', kind: ['News'], related: [312], reading_time: 10 };
// updateContent writes some fields only
const update: Partial<FieldInputsByClass['ng_article']> = { title: 'Twelve minutes' };
// @ts-expect-error the image goes as an upload, never as a value
const wrong: FieldInputsByClass['ng_article'] = { title: 'x', image: 'harbour.jpg' };

// the facts of each field, as constants
const datatype: 'ezselection' = CLASS_FIELDS.ng_article.kind.datatype;
const options: readonly ['News', 'Opinion'] = CLASS_FIELDS.ng_article.kind.options;
const required: true = CLASS_FIELDS.ng_article.title.required;

// the class map
const byClass: ContentByClass['image'] | undefined = undefined;
const identifiers: ClassIdentifier[] = ['folder', 'ng_article', 'image'];
const hash: string = SCHEMA_HASH;
const languages: readonly ['eng-US', 'ger-DE'] = LANGUAGES;
void [title, input, update, wrong, datatype, options, required, byClass, identifiers, hash, languages];
`;

const files: Record<string, string> = { '/exponential.ts': generated, '/datatypes.ts': DATATYPES_STUB, '/use.ts': usage };
const options: ts.CompilerOptions = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, types: [] };
const host = ts.createCompilerHost(options);
const readFile = host.readFile.bind(host);
host.fileExists = (name) => name in files || ts.sys.fileExists(name);
host.readFile = (name) => files[name] ?? readFile(name);
host.getSourceFile = (name, version) => {
  const text = files[name] ?? ts.sys.readFile(name);
  return text === undefined ? undefined : ts.createSourceFile(name, text, version);
};
const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram(['/use.ts'], options, host));
const messages = diagnostics.map((d) => `${d.file?.fileName ?? ''}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`);
show(messages.length === 0 ? 'the generated module and its use type-check' : messages);
assert.deepEqual(messages, []);
