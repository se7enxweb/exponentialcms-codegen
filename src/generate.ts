/**
 * Writes TypeScript types for the content classes of an Exponential siteaccess: one interface per class (its
 * GraphQL type), the map of classes, the field facts, and the typed field inputs of mutations. The input is the
 * answer of the root query `contentClasses` (or the summary of `exp:graphql:schema --format=summary`).
 */

/** An attribute as `contentClasses` describes it. */
export interface ClassFieldDescription {
  identifier: string;
  fieldName: string;
  name?: string;
  description?: string;
  datatype: string;
  graphqlType?: string | null;
  mapped?: boolean;
  required?: boolean;
  translatable?: boolean;
  searchable?: boolean;
  options?: { id: number; name: string | null }[];
}

/** A class as `contentClasses` describes it. */
export interface ClassDescription {
  identifier: string;
  typeName: string;
  name?: string;
  description?: string;
  container?: boolean;
  fields: ClassFieldDescription[];
}

export interface SchemaDescription {
  classes: ClassDescription[];
  schemaHash?: string;
  siteaccess?: string;
  languages?: string[];
  source?: string;
}

export interface GenerateOptions {
  /** The module the value types come from (default @exponentialcms/datatypes). */
  datatypesModule?: string;
  /** A line at the top saying where the types come from (default: the source of the description). */
  banner?: string;
}

/** Reads `exp:graphql:schema --format=summary` (classes: identifier, type, fields: attribute, field, ...) too. */
export function normalizeDescription(input: unknown): SchemaDescription {
  const root = isRecord(input) && isRecord(input['data']) ? input['data'] : input;
  if (!isRecord(root)) {
    throw new TypeError('The description is not an object');
  }
  const rawClasses = Array.isArray(root['contentClasses']) ? root['contentClasses'] : root['classes'];
  if (!Array.isArray(rawClasses)) {
    throw new TypeError('The description has no contentClasses (or classes)');
  }
  const classes: ClassDescription[] = rawClasses.map((raw, i) => {
    if (!isRecord(raw)) {
      throw new TypeError(`Class ${i} is not an object`);
    }
    const identifier = stringField(raw, 'identifier', `class ${i}`);
    const typeName = typeof raw['typeName'] === 'string' ? raw['typeName'] : stringField(raw, 'type', identifier);
    const fields = Array.isArray(raw['fields']) ? raw['fields'] : [];
    const out: ClassDescription = {
      identifier,
      typeName,
      fields: fields.map((f, j): ClassFieldDescription => {
        if (!isRecord(f)) {
          throw new TypeError(`Field ${j} of ${identifier} is not an object`);
        }
        const fieldIdentifier = typeof f['identifier'] === 'string' ? f['identifier'] : stringField(f, 'attribute', `${identifier} field ${j}`);
        const field: ClassFieldDescription = {
          identifier: fieldIdentifier,
          fieldName: typeof f['fieldName'] === 'string' ? f['fieldName'] : stringField(f, 'field', fieldIdentifier),
          datatype: stringField(f, 'datatype', fieldIdentifier),
        };
        copyOptional(f, field, ['name', 'description', 'graphqlType']);
        for (const key of ['mapped', 'required', 'translatable', 'searchable'] as const) {
          if (typeof f[key] === 'boolean') {
            field[key] = f[key];
          }
        }
        if (Array.isArray(f['options'])) {
          field.options = f['options'].filter(isRecord).map((o) => ({ id: Number(o['id']), name: typeof o['name'] === 'string' ? o['name'] : null }));
        }
        return field;
      }),
    };
    copyOptional(raw, out, ['name', 'description']);
    if (typeof raw['container'] === 'boolean') {
      out.container = raw['container'];
    }
    return out;
  });
  const description: SchemaDescription = { classes };
  const siteaccess = isRecord(root['siteaccess']) ? root['siteaccess'] : undefined;
  const hash = siteaccess?.['schemaHash'] ?? root['schemaHash'];
  if (typeof hash === 'string') {
    description.schemaHash = hash;
  }
  if (typeof siteaccess?.['name'] === 'string') {
    description.siteaccess = siteaccess['name'];
  }
  if (Array.isArray(siteaccess?.['languages'])) {
    description.languages = siteaccess['languages'].filter((l): l is string => typeof l === 'string');
  }
  return description;
}

/** The value types of @exponentialcms/datatypes, by GraphQL type name. */
const VALUE_TYPES = new Set([
  'RichText', 'Image', 'ImageVariation', 'BinaryFile', 'Price', 'Link', 'SelectionOption', 'Country', 'Author', 'Matrix',
  'GeoLocation', 'Rating', 'Metadata', 'EnhancedLink', 'OptionList', 'OptionGroup', 'Range', 'CurrencyPrice', 'EnumValue',
  'Tag', 'Location',
]);

/** The datatypes whose value a mutation writes (FieldValueInputs of @exponentialcms/datatypes). */
const VALUE_DATATYPES = new Set([
  'ezstring', 'eztext', 'ezemail', 'ezisbn', 'ezidentifier', 'ezinteger', 'ezfloat', 'ezboolean', 'ezdate', 'ezdatetime',
  'eztime', 'ezxmltext', 'ezselection', 'ezcountry', 'ezkeyword', 'ezurl', 'ezauthor', 'ezmatrix', 'ezobjectrelation',
  'ezobjectrelationlist', 'ezprice',
]);

const FILE_DATATYPES = new Set(['ezimage', 'ezbinaryfile', 'ezmedia']);

const RESERVED = new Set([
  'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do', 'else', 'enum', 'export',
  'extends', 'false', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof', 'new', 'null', 'return', 'super',
  'switch', 'this', 'throw', 'true', 'try', 'typeof', 'var', 'void', 'while', 'with', 'implements', 'interface', 'let',
  'package', 'private', 'protected', 'public', 'static', 'yield', 'any', 'boolean', 'number', 'string', 'symbol', 'never',
  'unknown', 'object', 'undefined', 'type', 'AnyContent', 'ContentByClass', 'ClassIdentifier', 'CLASS_FIELDS', 'SCHEMA_HASH',
  'Exp', 'FieldInputsByClass', 'LANGUAGES', 'isClass',
]);

/** A TypeScript type for a GraphQL type reference ([Tag!]!, Image, String). */
export function typeScriptType(graphqlType: string | null | undefined, contentType = 'AnyContent', ns = 'Exp'): string {
  if (!graphqlType) {
    return 'string | null';
  }
  const parse = (text: string): { type: string; rest: string } => {
    let rest = text.trim();
    let type: string;
    if (rest.startsWith('[')) {
      const inner = parse(rest.slice(1));
      rest = inner.rest.trim();
      if (!rest.startsWith(']')) {
        throw new TypeError(`Not a GraphQL type: ${graphqlType}`);
      }
      rest = rest.slice(1);
      type = `${wrap(inner.type)}[]`;
    } else {
      const match = /^[_A-Za-z][_0-9A-Za-z]*/.exec(rest);
      if (!match) {
        throw new TypeError(`Not a GraphQL type: ${graphqlType}`);
      }
      rest = rest.slice(match[0].length);
      type = namedType(match[0], contentType, ns);
    }
    if (rest.trimStart().startsWith('!')) {
      return { type, rest: rest.trimStart().slice(1) };
    }
    return { type: `${type} | null`, rest };
  };
  const result = parse(graphqlType);
  if (result.rest.trim() !== '') {
    throw new TypeError(`Not a GraphQL type: ${graphqlType}`);
  }
  return result.type;
}

function wrap(type: string): string {
  return type.includes('|') ? `(${type})` : type;
}

function namedType(name: string, contentType: string, ns: string): string {
  switch (name) {
    case 'String':
    case 'ID':
      return 'string';
    case 'Int':
    case 'Float':
      return 'number';
    case 'Boolean':
      return 'boolean';
    case 'Content':
      return contentType;
    default:
      return VALUE_TYPES.has(name) ? `${ns}.${name}` : 'unknown';
  }
}

function tsName(typeName: string, used: Set<string>): string {
  const base = /^[A-Za-z_$][\w$]*$/.test(typeName) && !RESERVED.has(typeName) ? typeName : `Content_${typeName.replace(/[^\w$]/g, '_')}`;
  let name = base;
  for (let n = 2; used.has(name) || RESERVED.has(name); n++) {
    name = `${base}_${n}`;
  }
  used.add(name);
  return name;
}

function propertyKey(name: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
}

function comment(lines: (string | undefined)[], indent = ''): string {
  const text = lines.filter((l): l is string => Boolean(l && l.trim())).map((l) => l.replace(/\*\//g, '*\\/').replace(/\s+/g, ' ').trim());
  if (text.length === 0) {
    return '';
  }
  return `${indent}/** ${text.join(' — ')} */\n`;
}

/** The TypeScript module of a schema description. */
export function generate(description: SchemaDescription, options: GenerateOptions = {}): string {
  const module = options.datatypesModule ?? '@exponentialcms/datatypes';
  const used = new Set<string>();
  const classes = description.classes.map((c) => ({ ...c, ts: tsName(c.typeName, used) }));
  const out: string[] = [];
  const banner = options.banner ?? `Generated by @exponentialcms/codegen${description.source ? ` from ${description.source}` : ''}`;
  // the values come from the server or the command line: one comment line, whatever they hold
  const line = (text: string): string => text.replace(/[\r\n\u2028\u2029]+/g, ' ');
  out.push(line(`// ${banner}${description.siteaccess ? `, siteaccess ${description.siteaccess}` : ''}${description.schemaHash ? `, schema ${description.schemaHash}` : ''}.`));
  out.push('// Do not edit: run the generator again when the schema hash changes.');
  out.push('/* eslint-disable */');
  out.push(`import type * as Exp from ${JSON.stringify(module)};`);
  out.push('');
  out.push(`/** The schema hash the types were generated from (siteaccess { schemaHash }). */`);
  out.push(`export const SCHEMA_HASH = ${JSON.stringify(description.schemaHash ?? '')};`);
  if (description.languages) {
    out.push(`/** The languages of the siteaccess. */`);
    out.push(`export const LANGUAGES = ${JSON.stringify(description.languages)} as const;`);
  }
  out.push('');
  for (const c of classes) {
    out.push(comment([c.name ? `${c.name} (class ${c.identifier})` : `Class ${c.identifier}`, c.description]).trimEnd());
    out.push(`export interface ${c.ts} extends Exp.ContentBase {`);
    out.push(`  __typename?: ${JSON.stringify(c.typeName)};`);
    out.push(`  classIdentifier: ${JSON.stringify(c.identifier)};`);
    for (const f of c.fields) {
      const doc = comment([f.name, `${f.datatype}${f.required ? ', required' : ''}${f.translatable === false ? ', not translatable' : ''}`, f.description], '  ');
      if (doc) {
        out.push(doc.trimEnd());
      }
      out.push(`  ${propertyKey(f.fieldName)}: ${typeScriptType(f.graphqlType ?? 'String', 'AnyContent')};`);
    }
    out.push('}');
    out.push('');
  }
  out.push('/** Every content type of the schema. */');
  out.push(`export type AnyContent = ${classes.length ? classes.map((c) => c.ts).join(' | ') : 'Exp.ContentBase'};`);
  out.push('');
  out.push('/** The content type of each class identifier. */');
  out.push('export interface ContentByClass {');
  for (const c of classes) {
    out.push(`  ${propertyKey(c.identifier)}: ${c.ts};`);
  }
  out.push('}');
  out.push('');
  out.push('export type ClassIdentifier = keyof ContentByClass;');
  out.push('');
  out.push('/** Narrows a content to its class. */');
  out.push('export function isClass<K extends ClassIdentifier>(content: { classIdentifier: string } | null | undefined, identifier: K): content is ContentByClass[K] {');
  out.push('  return content?.classIdentifier === identifier;');
  out.push('}');
  out.push('');
  out.push('/** The fields of each class: the attribute, its datatype and what the class says of it. */');
  out.push('export const CLASS_FIELDS = {');
  for (const c of classes) {
    out.push(`  ${propertyKey(c.identifier)}: {`);
    for (const f of c.fields) {
      const facts: string[] = [`field: ${JSON.stringify(f.fieldName)}`, `datatype: ${JSON.stringify(f.datatype)}`, `required: ${f.required === true}`, `translatable: ${f.translatable !== false}`];
      if (f.options && f.options.length) {
        facts.push(`options: ${JSON.stringify(f.options.map((o) => o.name ?? String(o.id)))}`);
      }
      out.push(`    ${propertyKey(f.identifier)}: { ${facts.join(', ')} },`);
    }
    out.push('  },');
  }
  out.push('} as const;');
  out.push('');
  out.push('/** The values a mutation writes for each class, by attribute identifier (files go as uploads). */');
  out.push('export interface FieldInputsByClass {');
  for (const c of classes) {
    out.push(`  ${propertyKey(c.identifier)}: {`);
    for (const f of c.fields) {
      if (FILE_DATATYPES.has(f.datatype)) {
        continue;
      }
      const type = VALUE_DATATYPES.has(f.datatype) ? `Exp.FieldValueInputs[${JSON.stringify(f.datatype)}]` : 'string';
      const options = f.datatype === 'ezselection' && f.options && f.options.length ? ` /* ${f.options.map((o) => o.name ?? o.id).join(', ').replace(/\*\//g, '')} */` : '';
      out.push(`    ${propertyKey(f.identifier)}${f.required ? '' : '?'}: ${type};${options}`);
    }
    out.push('  };');
  }
  out.push('}');
  out.push('');
  return out.join('\n');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringField(record: Record<string, unknown>, key: string, where: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value === '') {
    throw new TypeError(`${where}: ${key} is missing`);
  }
  return value;
}

function copyOptional<T extends object>(from: Record<string, unknown>, to: T, keys: string[]): void {
  for (const key of keys) {
    if (typeof from[key] === 'string') {
      (to as Record<string, unknown>)[key] = from[key];
    }
  }
}
