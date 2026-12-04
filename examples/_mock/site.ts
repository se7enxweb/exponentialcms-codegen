/**
 * A mock Exponential site for the examples: it answers the generator's request (the root query `contentClasses`
 * with `siteaccess { schemaHash }`) as a real installation does, either as a fetch function (for fetchDescription)
 * or as a local HTTP server (for the exponential-codegen command, which uses the global fetch). It is part of the
 * examples, not of the package: copy it into your own tests.
 */
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';

/** The answer of the demo siteaccess: three classes in the naming style `identifier`. */
export const CONTENT_CLASSES = {
  data: {
    siteaccess: { name: 'site', languages: ['eng-US', 'ger-DE'], schemaHash: '50c68965a5da' },
    contentClasses: [
      {
        identifier: 'folder', typeName: 'folder', name: 'Folder', description: 'A container for other content', container: true,
        fields: [
          { identifier: 'name', fieldName: 'name_field', name: 'Name', description: '', datatype: 'ezstring', graphqlType: 'String', mapped: true, required: true, translatable: true, searchable: true, options: [] },
          { identifier: 'short_description', fieldName: 'short_description', name: 'Summary', description: '', datatype: 'ezxmltext', graphqlType: 'RichText', mapped: true, required: false, translatable: true, searchable: true, options: [] },
        ],
      },
      {
        identifier: 'ng_article', typeName: 'ng_article', name: 'Article', description: 'A news article', container: false,
        fields: [
          { identifier: 'title', fieldName: 'title', name: 'Title', description: '', datatype: 'ezstring', graphqlType: 'String', mapped: true, required: true, translatable: true, searchable: true, options: [] },
          { identifier: 'intro', fieldName: 'intro', name: 'Intro', description: 'Shown in lists', datatype: 'ezxmltext', graphqlType: 'RichText', mapped: true, required: false, translatable: true, searchable: true, options: [] },
          { identifier: 'image', fieldName: 'image', name: 'Image', description: '', datatype: 'ezimage', graphqlType: 'Image', mapped: true, required: false, translatable: true, searchable: false, options: [] },
          { identifier: 'kind', fieldName: 'kind', name: 'Kind', description: '', datatype: 'ezselection', graphqlType: '[SelectionOption!]!', mapped: true, required: false, translatable: true, searchable: true, options: [{ id: 0, name: 'News' }, { id: 1, name: 'Opinion' }] },
          { identifier: 'related', fieldName: 'related', name: 'Related', description: '', datatype: 'ezobjectrelationlist', graphqlType: '[Content!]!', mapped: true, required: false, translatable: false, searchable: false, options: [] },
          { identifier: 'reading_time', fieldName: 'reading_time', name: 'Reading time', description: 'Minutes', datatype: 'ezinteger', graphqlType: 'Int', mapped: true, required: false, translatable: false, searchable: false, options: [] },
          { identifier: 'legacy_code', fieldName: 'legacy_code', name: 'Legacy code', description: '', datatype: 'myoldtype', graphqlType: 'String', mapped: false, required: false, translatable: true, searchable: false, options: [] },
        ],
      },
      {
        identifier: 'image', typeName: 'image', name: 'Image', description: '', container: false,
        fields: [
          { identifier: 'name', fieldName: 'name_field', name: 'Name', description: '', datatype: 'ezstring', graphqlType: 'String', mapped: true, required: true, translatable: true, searchable: true, options: [] },
          { identifier: 'image', fieldName: 'image', name: 'Image', description: '', datatype: 'ezimage', graphqlType: 'Image', mapped: true, required: true, translatable: false, searchable: false, options: [] },
        ],
      },
    ],
  },
};

/** The same classes as `./console exp:graphql:schema --format=summary` writes them. */
export const SUMMARY = {
  schema: 'exp-graphql-schema-summary/1',
  schemaHash: '50c68965a5da',
  naming: 'identifier',
  extensions: [],
  classes: CONTENT_CLASSES.data.contentClasses.map((c) => ({
    identifier: c.identifier,
    type: c.typeName,
    fields: c.fields.map((f) => ({ attribute: f.identifier, field: f.fieldName, datatype: f.datatype, mapped: f.mapped })),
  })),
};

/** One request the mock received. */
export interface MockRequest {
  url: string;
  headers: Record<string, string>;
  query: string;
}

export interface MockOptions {
  /** The answer (default CONTENT_CLASSES). */
  answer?: unknown;
  /** The HTTP status (default 200). */
  status?: number;
  /** Refuse requests without a key, as Introspection=signed-in does (default true). */
  requireKey?: boolean;
  /** A body that is not JSON (an HTML error page). */
  text?: string;
}

function reply(options: MockOptions, authorization: string | undefined): { status: number; body: string } {
  if (options.text !== undefined) return { status: options.status ?? 200, body: options.text };
  if ((options.requireKey ?? true) && !authorization?.startsWith('Bearer expk_')) {
    return {
      status: 200,
      body: JSON.stringify({ errors: [{ message: 'The schema may be read by signed-in requests only.', extensions: { code: 'INTROSPECTION_DISABLED', requestId: '0000000000000001' } }], data: null }),
    };
  }
  return { status: options.status ?? 200, body: JSON.stringify(options.answer ?? CONTENT_CLASSES) };
}

/** A fetch function that answers like the site (for fetchDescription({ fetch })). */
export function mockFetch(options: MockOptions = {}): { fetch: (input: string, init: RequestInit) => Promise<Response>; requests: MockRequest[] } {
  const requests: MockRequest[] = [];
  const fetch = async (input: string, init: RequestInit): Promise<Response> => {
    const headers = { ...(init.headers as Record<string, string>) };
    requests.push({ url: input, headers, query: (JSON.parse(String(init.body)) as { query: string }).query });
    const { status, body } = reply(options, headers['Authorization']);
    return new Response(body, { status, headers: { 'Content-Type': 'application/json' } });
  };
  return { fetch, requests };
}

/** A local HTTP server that answers like the site (for the command line, which uses the global fetch). */
export async function startMockServer(options: MockOptions = {}): Promise<{ url: string; requests: MockRequest[]; close: () => Promise<void> }> {
  const requests: MockRequest[] = [];
  const server = createServer((req: IncomingMessage, res) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => (body += chunk));
    req.on('end', () => {
      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers[k] = v;
      requests.push({ url: req.url ?? '', headers, query: body ? (JSON.parse(body) as { query: string }).query : '' });
      const out = reply(options, headers['authorization']);
      res.writeHead(out.status, { 'Content-Type': 'application/json' });
      res.end(out.body);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    requests,
    close: () => new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve()))),
  };
}

/** Prints unless the examples runner asked for quiet output. */
export function show(...values: unknown[]): void {
  if (process.env['EXAMPLES_QUIET'] !== '1') console.log(...values);
}
