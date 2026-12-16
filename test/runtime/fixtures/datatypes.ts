// A stand-in of the value types of @exponentialcms/datatypes that the generated fixture module imports (type only:
// the compiled exponential.js imports nothing), so the type check compiles the generated module.
export interface Location { id: number; urlAlias: string | null }
export interface ContentBase { id: number; remoteId: string; name: string; classIdentifier: string; url: string | null; urlAlias: string | null; language: string; location: Location | null }
export interface RichText { html: string | null; text: string | null }
export interface Image { alt: string | null; url: string | null; width: number | null; height: number | null }
export interface SelectionOption { id: number; name: string | null }
export interface Tag { id: number; keyword: string | null }
export interface FieldValueInputs { ezstring: string; ezxmltext: string; ezinteger: number; ezselection: string | string[]; ezobjectrelationlist: number[]; ezimage: never; eztags: string[] }
