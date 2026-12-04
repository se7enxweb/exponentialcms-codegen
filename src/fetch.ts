/** Reads the description of the content classes from a site: one GraphQL request, no dependency. */

import { normalizeDescription, type SchemaDescription } from './generate.js';

/**
 * The query {@link fetchDescription} sends: `siteaccess { name languages schemaHash }` and every field of
 * `contentClasses`. Send it with a client of your own to record a fixture or add retries.
 *
 * @example
 * ```ts
 * import { DESCRIPTION_QUERY, normalizeDescription } from '@exponentialcms/codegen';
 *
 * const response = await fetch('https://www.example.com/api/graphql', {
 *   method: 'POST',
 *   headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env['EXPONENTIAL_API_KEY'] ?? ''}` },
 *   body: JSON.stringify({ query: DESCRIPTION_QUERY }),
 * });
 * const fromSite = normalizeDescription(await response.json());
 * ```
 */
export const DESCRIPTION_QUERY = `query ExponentialCodegen {
  siteaccess { name languages schemaHash }
  contentClasses {
    identifier typeName name description container
    fields { identifier fieldName name description datatype graphqlType mapped required translatable searchable options { id name } }
  }
}`;

/**
 * Options of {@link fetchDescription}.
 *
 * @example
 * ```ts
 * import type { FetchDescriptionOptions } from '@exponentialcms/codegen';
 *
 * const options: FetchDescriptionOptions = {
 *   url: 'https://www.example.com',                       // or https://www.example.com/api/graphql
 *   siteaccess: 'site',                                    // X-Siteaccess
 *   apiKey: process.env['EXPONENTIAL_API_KEY'] ?? '',     // a key with graphql:read
 *   fetch: globalThis.fetch,                               // your own fetch (tests, proxies)
 * };
 * ```
 */
export interface FetchDescriptionOptions {
  /** The site (https://www.example.com) or the end point (.../api/graphql). */
  url: string;
  siteaccess?: string;
  /** A personal API key with graphql:read: the classes are answered where introspection is allowed. */
  apiKey?: string;
  fetch?: (input: string, init: RequestInit) => Promise<Response>;
}

/**
 * Reads the description of the content classes from a site: one `POST` of {@link DESCRIPTION_QUERY} to
 * `/api/graphql`, with `X-Siteaccess` and the key as `Authorization: Bearer` when given. No retries and no timeout:
 * wrap it, or pass a `fetch` that has them.
 *
 * @param options - See {@link FetchDescriptionOptions}.
 * @returns The description, with `source` set to the end point.
 * @throws Error when the answer is not JSON (`<endpoint> answered <status> without JSON`) or has GraphQL errors
 * (`<endpoint>: <CODE> <message>`, with a hint for `INTROSPECTION_DISABLED` and `VALIDATION`); the runtime's error
 * when the network fails; TypeError when the answer is not a description.
 *
 * @example
 * ```ts
 * import { fetchDescription } from '@exponentialcms/codegen';
 *
 * const fetched = await fetchDescription({
 *   url: 'https://www.example.com',
 *   siteaccess: 'site',
 *   apiKey: process.env['EXPONENTIAL_API_KEY'] ?? '',
 * });
 * console.log(`${fetched.classes.length} classes, schema ${fetched.schemaHash ?? 'unknown'}`);
 * ```
 */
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
