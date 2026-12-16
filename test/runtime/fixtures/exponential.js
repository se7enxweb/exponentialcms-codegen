/** The schema hash the types were generated from (siteaccess { schemaHash }). */
export const SCHEMA_HASH = "0123456789ab";
/** The languages of the siteaccess. */
export const LANGUAGES = ["eng-GB", "ger-DE"];
/** Narrows a content to its class. */
export function isClass(content, identifier) {
    return content?.classIdentifier === identifier;
}
/** The fields of each class: the attribute, its datatype and what the class says of it. */
export const CLASS_FIELDS = {
    folder: {
        name: { field: "name_field", datatype: "ezstring", required: true, translatable: true },
        short_description: { field: "short_description", datatype: "ezxmltext", required: false, translatable: true },
    },
    ng_article: {
        title: { field: "title", datatype: "ezstring", required: true, translatable: true },
        image: { field: "image", datatype: "ezimage", required: false, translatable: true },
        rating: { field: "rating", datatype: "ezinteger", required: false, translatable: false },
        kind: { field: "kind", datatype: "ezselection", required: false, translatable: true, options: ["News", "Opinion"] },
        related: { field: "related", datatype: "ezobjectrelationlist", required: false, translatable: true },
        tags: { field: "tags", datatype: "eztags", required: false, translatable: true },
        custom: { field: "custom", datatype: "mycustomtype", required: false, translatable: true },
        layout: { field: "layout", datatype: "exlayout", required: false, translatable: true },
    },
    class: {},
};
