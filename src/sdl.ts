/**
 * Writes a self-contained TypeScript module from the GraphQL schema (SDL) an Exponential site serves at
 * `/api/graphql/schema.graphql`: per content class a fragment that selects every field of its type, the type of
 * that selection, and typed documents (`<Type>ByNode`, `<Type>ByContentId`) for `client.request()` of
 * `@exponentialcms/client`; enums as string unions. Fields that point to other content select a reference
 * (`id name classIdentifier url`); lists of children are left to `children(...)` queries.
 *
 * No GraphQL library is needed: the SDL the server prints (webonyx's SchemaPrinter) is read by a small parser.
 */

/**
 * A field of an object or interface type.
 *
 * @example
 * ```ts
 * import { parseSdl, type SdlField } from '@exponentialcms/codegen';
 *
 * const title: SdlField | undefined = parseSdl('type folder { title: String }').get('folder')?.fields[0];
 * ```
 */
export interface SdlField {
  name: string;
  type: string;
  description?: string;
  /** The arguments: name => type (with ! when required) and whether it has a default. */
  args: { name: string; type: string; hasDefault: boolean }[];
}

/**
 * A named type of the schema.
 *
 * @example
 * ```ts
 * import { parseSdl, type SdlType } from '@exponentialcms/codegen';
 *
 * const order: SdlType | undefined = parseSdl('enum SortOrder { ASC DESC }').get('SortOrder');
 * order?.values; // ['ASC', 'DESC']
 * ```
 */
export interface SdlType {
  kind: 'type' | 'interface' | 'enum' | 'union' | 'input' | 'scalar';
  name: string;
  description?: string;
  interfaces: string[];
  fields: SdlField[];
  values: string[];
  members: string[];
}

/** The words that begin a definition. */
const KEYWORDS = new Set(['type', 'interface', 'enum', 'union', 'input', 'scalar', 'schema', 'directive', 'extend']);

/**
 * Reads the type definitions of an SDL.
 *
 * @param sdl - The schema language.
 * @returns The named types, by name.
 *
 * @example
 * ```ts
 * import { parseSdl } from '@exponentialcms/codegen';
 *
 * const types = parseSdl('type Folder implements Content { id: Int! name: String! }');
 * types.get('Folder')?.fields.map((f) => f.name); // ['id', 'name']
 * ```
 */
export function parseSdl(sdl: string): Map<string, SdlType> {
  const tokens = tokenize(sdl);
  const types = new Map<string, SdlType>();
  let i = 0;
  let description: string | undefined;
  const peek = (): string | undefined => tokens[i];
  const next = (): string => {
    const t = tokens[i++];
    if (t === undefined) {
      throw new SyntaxError('Unexpected end of the SDL');
    }
    return t;
  };
  const expect = (value: string): void => {
    const t = next();
    if (t !== value) {
      throw new SyntaxError(`Expected ${value} in the SDL, found ${t}`);
    }
  };
  const typeRef = (): string => {
    let text: string;
    if (peek() === '[') {
      next();
      text = `[${typeRef()}]`;
      expect(']');
    } else {
      text = next();
    }
    if (peek() === '!') {
      next();
      text += '!';
    }
    return text;
  };
  const skipValue = (): void => {
    // a default value or a directive argument: up to the next name: or ) at this level
    let depth = 0;
    while (peek() !== undefined) {
      const t = peek() as string;
      if (depth === 0 && (t === ')' || (/^[_A-Za-z]\w*$/.test(t) && tokens[i + 1] === ':'))) {
        return;
      }
      if (t === '[' || t === '{' || t === '(') depth++;
      if (t === ']' || t === '}' || t === ')') depth--;
      next();
    }
  };
  const directives = (): void => {
    while (peek() === '@') {
      next();
      next();
      if (peek() === '(') {
        next();
        let depth = 1;
        while (depth > 0) {
          const t = next();
          if (t === '(') depth++;
          if (t === ')') depth--;
        }
      }
    }
  };
  while (i < tokens.length) {
    const t = next();
    if (t.startsWith('"')) {
      description = unquote(t);
      continue;
    }
    if (t === 'schema') {
      // schema { query: Query }: no types
      if (peek() === '{') {
        while (next() !== '}') { /* the root operation types */ }
      }
      description = undefined;
      continue;
    }
    if (t === 'directive') {
      // directive @name(args) repeatable on LOCATION | LOCATION
      next();
      next();
      if (peek() === '(') {
        let depth = 0;
        do {
          const x = next();
          if (x === '(') depth++;
          if (x === ')') depth--;
        } while (depth > 0);
      }
      while (peek() !== undefined && !KEYWORDS.has(peek() as string) && !(peek() as string).startsWith('"')) next();
      description = undefined;
      continue;
    }
    if (!['type', 'interface', 'enum', 'union', 'input', 'scalar'].includes(t)) {
      continue;
    }
    const kind = t as SdlType['kind'];
    const type: SdlType = { kind, name: next(), interfaces: [], fields: [], values: [], members: [] };
    if (description !== undefined) type.description = description;
    description = undefined;
    if (peek() === 'implements') {
      next();
      while (peek() !== undefined && peek() !== '{' && peek() !== '@') {
        const x = next();
        if (x !== '&') type.interfaces.push(x);
      }
    }
    directives();
    if (kind === 'union') {
      if (peek() === '=') {
        next();
        while (peek() !== undefined && (peek() === '|' || (/^[_A-Za-z]\w*$/.test(peek() as string) && !KEYWORDS.has(peek() as string)))) {
          const x = next();
          if (x !== '|') type.members.push(x);
        }
      }
    } else if (kind !== 'scalar' && peek() === '{') {
      next();
      let memberDescription: string | undefined;
      while (peek() !== '}') {
        const x = next();
        if (x.startsWith('"')) {
          memberDescription = unquote(x);
          continue;
        }
        if (kind === 'enum') {
          type.values.push(x);
          directives();
          memberDescription = undefined;
          continue;
        }
        const field: SdlField = { name: x, type: '', args: [] };
        if (memberDescription !== undefined) field.description = memberDescription;
        memberDescription = undefined;
        if (peek() === '(') {
          next();
          while (peek() !== ')') {
            const a = next();
            if (a.startsWith('"')) continue;
            expect(':');
            const argType = typeRef();
            let hasDefault = false;
            if (peek() === '=') {
              next();
              hasDefault = true;
              skipValue();
            }
            directives();
            field.args.push({ name: a, type: argType, hasDefault });
          }
          next();
        }
        expect(':');
        field.type = typeRef();
        if (peek() === '=') {
          next();
          skipValue();
        }
        directives();
        type.fields.push(field);
      }
      next();
    }
    types.set(type.name, type);
  }
  return types;
}

function unquote(token: string): string {
  if (token.startsWith('"""')) {
    return token.slice(3, -3).trim();
  }
  try {
    return JSON.parse(token) as string;
  } catch {
    return token.slice(1, -1);
  }
}

function tokenize(sdl: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < sdl.length) {
    const c = sdl[i] as string;
    if (/[\s,\uFEFF]/.test(c)) {
      i++;
    } else if (c === '#') {
      while (i < sdl.length && sdl[i] !== '\n') i++;
    } else if (sdl.startsWith('"""', i)) {
      const end = sdl.indexOf('"""', i + 3);
      if (end < 0) throw new SyntaxError('Unterminated block string in the SDL');
      tokens.push(sdl.slice(i, end + 3));
      i = end + 3;
    } else if (c === '"') {
      let j = i + 1;
      while (j < sdl.length && sdl[j] !== '"') j += sdl[j] === '\\' ? 2 : 1;
      tokens.push(sdl.slice(i, j + 1));
      i = j + 1;
    } else if ('{}()[]:!=@|&$'.includes(c)) {
      tokens.push(c);
      i++;
    } else if (sdl.startsWith('...', i)) {
      tokens.push('...');
      i += 3;
    } else {
      const match = /^[-\w.]+/.exec(sdl.slice(i));
      if (!match) throw new SyntaxError(`Unexpected character ${c} in the SDL`);
      tokens.push(match[0]);
      i += match[0].length;
    }
  }
  return tokens;
}

/**
 * Options of {@link generateFromSdl}.
 *
 * @example
 * ```ts
 * import { generateFromSdl, type SdlGenerateOptions } from '@exponentialcms/codegen';
 *
 * declare const sdl: string;
 * const options: SdlGenerateOptions = { schemaHash: '0123456789ab', source: 'schema.graphql' };
 * const code = generateFromSdl(sdl, options);
 * ```
 */
export interface SdlGenerateOptions {
  /** The schema hash (X-GraphQL-Schema, or the .sha file of exp:graphql:schema:export). */
  schemaHash?: string;
  source?: string;
}

const SCALARS: Record<string, string> = { String: 'string', ID: 'string', Int: 'number', Float: 'number', Boolean: 'boolean' };
/** The types of other content: selected as a reference. */
const REFERENCE = 'id name classIdentifier url';
const LOCATION_REFERENCE = 'id parentId depth urlAlias';

function named(type: string): string {
  return type.replace(/[[\]!]/g, '');
}

function tsOf(type: string, inner: (name: string) => string): string {
  const nonNull = type.endsWith('!');
  const bare = nonNull ? type.slice(0, -1) : type;
  let ts: string;
  if (bare.startsWith('[')) {
    const element = tsOf(bare.slice(1, -1), inner);
    ts = `${/[|&]/.test(element) ? `(${element})` : element}[]`;
  } else {
    ts = inner(bare);
  }
  return nonNull ? ts : `${ts} | null`;
}

/**
 * Writes the TypeScript module of an SDL of an Exponential site.
 *
 * @param sdl - The schema language (`/api/graphql/schema.graphql`, or `exp:graphql:schema:export`).
 * @param options - The schema hash and where it came from.
 * @returns The module's source.
 *
 * @example
 * ```ts
 * import { readFile, writeFile } from 'node:fs/promises';
 * import { generateFromSdl } from '@exponentialcms/codegen';
 *
 * const sdl = await readFile('schema.graphql', 'utf8');
 * const hash = (await readFile('schema.graphql.sha', 'utf8')).trim();
 * await writeFile('src/exponential-graphql.ts', generateFromSdl(sdl, { schemaHash: hash, source: 'schema.graphql' }));
 * ```
 */
export function generateFromSdl(sdl: string, options: SdlGenerateOptions = {}): string {
  const types = parseSdl(sdl);
  const content = types.get('Content');
  if (!content || content.kind !== 'interface') {
    throw new TypeError('Not the GraphQL schema of an Exponential site (no interface Content)');
  }
  const classes = [...types.values()].filter((t) => t.kind === 'type' && t.interfaces.includes('Content')).sort((a, b) => a.name.localeCompare(b.name));
  const tsName = (name: string): string => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : `_${name.replace(/[^\w$]/g, '_')}`);
  const out: string[] = [];
  out.push(`// Generated by @exponentialcms/codegen from ${(options.source ?? 'a GraphQL schema').replace(/[\r\n]+/g, ' ')}${options.schemaHash ? `, schema ${options.schemaHash}` : ''}.`);
  out.push('// Do not edit: run the generator again when the schema hash changes (X-GraphQL-Schema).');
  out.push('/* eslint-disable */');
  out.push('');
  out.push('/** The GraphQL schema hash the module was generated from. */');
  out.push(`export const GRAPHQL_SCHEMA_HASH = ${JSON.stringify(options.schemaHash ?? '')};`);
  out.push('');
  out.push('/** A query text typed with its answer and variables (the same shape as TypedDocument of @exponentialcms/client). */');
  out.push('export type TypedDocument<TData = unknown, TVariables = Record<string, unknown>> = string & {');
  out.push('  readonly __exponentialData?: TData;');
  out.push('  readonly __exponentialVariables?: TVariables;');
  out.push('};');
  out.push('');
  out.push('/** Other content, as a field that points to it selects it. */');
  out.push('export interface ContentRef { id: number; name: string; classIdentifier: string; url: string | null }');
  out.push('/** A location, as a field that points to it selects it. */');
  out.push('export interface LocationRef { id: number; parentId: number | null; depth: number; urlAlias: string | null }');
  out.push('');
  for (const type of [...types.values()].filter((t) => t.kind === 'enum').sort((a, b) => a.name.localeCompare(b.name))) {
    out.push(`export type ${tsName(type.name)} = ${type.values.map((v) => JSON.stringify(v)).join(' | ') || 'never'};`);
  }
  out.push('');

  // selection and its type, for a named output type, at a depth
  const valueTypes = new Map<string, { selection: string; ts: string }>();
  const select = (typeName: string, depth: number): { selection: string; ts: string } | null => {
    if (SCALARS[typeName]) return { selection: '', ts: SCALARS[typeName] as string };
    const type = types.get(typeName);
    if (!type) return null;
    if (type.kind === 'scalar') return { selection: '', ts: 'unknown' };
    if (type.kind === 'enum') return { selection: '', ts: tsName(type.name) };
    if (typeName === 'Content' || type.interfaces.includes('Content') || type.kind === 'union') return { selection: `{ ${REFERENCE} }`, ts: 'ContentRef' };
    if (typeName === 'Location') return { selection: `{ ${LOCATION_REFERENCE} }`, ts: 'LocationRef' };
    if (/Connection$|SearchResult$|Edge$/.test(typeName) || depth > 3) return null;
    const known = valueTypes.get(typeName);
    if (known) return known;
    const fields = selectFields(type, depth + 1);
    if (!fields.length) return null;
    const result = { selection: `{ ${fields.map((f) => f.selection).join(' ')} }`, ts: tsName(typeName) };
    valueTypes.set(typeName, result);
    out.push(`${type.description ? `/** ${type.description.replace(/\*\//g, '*\\/').replace(/\s+/g, ' ')} */\n` : ''}export interface ${tsName(typeName)} {`);
    for (const f of fields) out.push(`  ${f.name}: ${f.ts};`);
    out.push('}');
    out.push('');
    return result;
  };
  const selectFields = (type: SdlType, depth: number): { name: string; selection: string; ts: string }[] => {
    const fields: { name: string; selection: string; ts: string }[] = [];
    for (const field of type.fields) {
      if (field.args.some((a) => a.type.endsWith('!') && !a.hasDefault)) continue;
      const inner = select(named(field.type), depth);
      if (!inner) continue;
      fields.push({ name: field.name, selection: inner.selection ? `${field.name} ${inner.selection}` : field.name,
                    ts: tsOf(field.type, () => inner.ts) });
    }
    return fields;
  };

  const classOut: string[] = [];
  const map: string[] = [];
  for (const type of classes) {
    const ts = tsName(type.name);
    const fields = selectFields(type, 1);
    const fragment = `fragment ${type.name}Fields on ${type.name} { ${fields.map((f) => f.selection).join(' ')} }`;
    classOut.push(`${type.description ? `/** ${type.description.replace(/\*\//g, '*\\/').replace(/\s+/g, ' ')} */\n` : ''}export interface ${ts} {`);
    classOut.push(`  __typename: ${JSON.stringify(type.name)};`);
    for (const f of fields) classOut.push(`  ${f.name}: ${f.ts};`);
    classOut.push('}');
    classOut.push(`/** Selects every field of ${type.name}. */`);
    classOut.push(`export const ${ts}Fragment = ${JSON.stringify(fragment)};`);
    classOut.push(`/** ${type.name} at a location (node id), or null when it is not there, not readable or of another class. */`);
    classOut.push(`export const ${ts}ByNode = ${JSON.stringify(`query ${type.name}ByNode($id: Int!, $language: String) { node(id: $id, language: $language) { __typename ... on ${type.name} { ...${type.name}Fields } } } ${fragment}`)} as TypedDocument<{ node: ${ts} | { __typename: string } | null }, { id: number; language?: string }>;`);
    classOut.push(`/** ${type.name} by its content id. */`);
    classOut.push(`export const ${ts}ByContentId = ${JSON.stringify(`query ${type.name}ByContentId($id: Int!, $language: String) { content(id: $id, language: $language) { __typename ... on ${type.name} { ...${type.name}Fields } } } ${fragment}`)} as TypedDocument<{ content: ${ts} | { __typename: string } | null }, { id: number; language?: string }>;`);
    classOut.push('');
    map.push(`  ${JSON.stringify(type.name)}: ${ts};`);
  }
  out.push(...classOut);
  out.push('/** The type of each class type name. */');
  out.push('export interface ContentByTypename {');
  out.push(...map);
  out.push('}');
  out.push('');
  out.push('/** Narrows an answer to a class type. */');
  out.push('export function isType<K extends keyof ContentByTypename>(value: { __typename: string } | null | undefined, typename: K): value is ContentByTypename[K] {');
  out.push('  return value?.__typename === typename;');
  out.push('}');
  return `${out.filter((l, i, all) => !(l === '' && all[i - 1] === '')).join('\n').replace(/\n+$/, '')}\n`;
}
