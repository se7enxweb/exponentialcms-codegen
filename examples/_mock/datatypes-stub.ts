/**
 * A small stand-in of @exponentialcms/datatypes with the names a generated module uses, so the examples can
 * type-check generated code without installing that package. In your project, install @exponentialcms/datatypes.
 */
export const DATATYPES_STUB = `
export interface Location { id: number; urlAlias: string | null }
export interface ContentBase { id: number; name: string; classIdentifier: string; url: string | null; location: Location | null }
export interface RichText { html: string | null; text: string | null }
export interface Image { alt: string | null; url: string | null }
export interface SelectionOption { id: number; name: string | null }
export interface FieldValueInputs {
  ezstring: string; ezxmltext: string; ezinteger: number; ezselection: string | string[]; ezobjectrelationlist: number[];
}
`;
