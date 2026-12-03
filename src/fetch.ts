/** Reads the description of the content classes from a site: one GraphQL request, no dependency. */

import { normalizeDescription, type SchemaDescription } from './generate.js';

export const DESCRIPTION_QUERY = `query ExponentialCodegen {
  siteaccess { name languages schemaHash }
  contentClasses {
    identifier typeName name description container
    fields { identifier fieldName name description datatype graphqlType mapped required translatable searchable options { id name } }
  }
}`;

export interface FetchDescriptionOptions {
  /** The site (https://www.example.com) or the end point (.../api/graphql). */
  url: string;
  siteaccess?: string;
  /** A personal API key with graphql:read: the classes are answered where introspection is allowed. */
  apiKey?: string;
  fetch?: (input: string, init: RequestInit) => Promise<Response>;
}

export async function fetchDescription(options: FetchDescriptionOptions): Promise<SchemaDescription> {
  const base = options.url.replace(/\/+$/, '');
  const endpoint = /\/api\/graphql$/.test(base) ? base : `${base}/api/graphql`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (options.siteaccess) {
    headers['X-Siteaccess'] = options.siteaccess;
  }
  if (options.apiKey) {
    headers['Authorization'] = `Bearer ${options.apiKey}`;
  }
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const response = await fetchImpl(endpoint, { method: 'POST', headers, body: JSON.stringify({ query: DESCRIPTION_QUERY }) });
  const text = await response.text();
  let answer: unknown;
  try {
    answer = JSON.parse(text);
  } catch {
    throw new Error(`${endpoint} answered ${response.status} without JSON`);
  }
  const errors = typeof answer === 'object' && answer !== null && Array.isArray((answer as { errors?: unknown }).errors)
    ? ((answer as { errors: { message?: string; extensions?: { code?: string } }[] }).errors)
    : [];
  if (errors.length > 0) {
    const codes = errors.map((e) => e.extensions?.code ?? 'UNKNOWN');
    const hint = codes.includes('INTROSPECTION_DISABLED')
      ? ' (sign in with an API key that has graphql:read: --api-key-env)'
      : codes.includes('VALIDATION') ? ' (the site\'s kernel has no contentClasses yet: use --input with exp:graphql:schema --format=summary)' : '';
    throw new Error(`${endpoint}: ${errors.map((e) => `${e.extensions?.code ?? ''} ${e.message ?? ''}`.trim()).join('; ')}${hint}`);
  }
  const description = normalizeDescription(answer);
  description.source = endpoint;
  return description;
}
