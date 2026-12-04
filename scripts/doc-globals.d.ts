// Ambient names the documentation's code blocks may use without setting them up first (scripts/check-doc-blocks.mjs
// type-checks every block with this file). Each stands for something your own application has.
import type { SchemaDescription } from '@exponentialcms/codegen';

declare global {
  /** A description of the content classes, as fetchDescription() or normalizeDescription() returns it. */
  const description: SchemaDescription;
  /** The address of your site, `https://www.example.com`. */
  const url: string;
  /** The text of a JSON file: a contentClasses answer or the summary of exp:graphql:schema --format=summary. */
  const json: string;
}

export {};
