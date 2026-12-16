# FAQ

**What this is.** Short answers to common questions about `@exponentialcms/codegen`. **When to use it.** Before opening
an issue.

Quick example: *Can I generate without a network?* Yes:

```bash
npx exponential-codegen --input summary.json --out src/exponential.ts
```

**Why not GraphQL Code Generator?**
You can use it too: the API supports introspection. This generator adds what the schema language does not say: which
class a type stands for, attribute identifiers, datatypes, required and translatable flags, selection options and the
inputs of mutations (`CLASS_FIELDS`, `FieldInputsByClass`), with the value types of `@exponentialcms/datatypes`.

**Does it generate types per query?**
No. It generates the content model. Type a query's answer with `Pick<ng_article, ...>`, or use a query builder.

**Should I commit the generated file?**
Yes. Builds then need no site and no key, reviews show schema changes, and `--check` has something to compare.

**Why are almost all fields nullable?**
The schema says so: an empty or unreadable value is `null`. Even a required attribute may be `null` in an answer.

**Why is my field `name_field`?**
The server renames attributes named like a field every content has (`name`, `url`, `children` ...).

**Can I rename types?**
Use the server's naming style `map` (`[GraphQLNaming] TypeNames[]`), so queries and types agree. Renaming only in
TypeScript would break the link to the queries.

**Does it need a key?**
For `--url`, by default yes (`graphql:read`): the class list is the schema, readable by signed-in requests. Not for
`--input`.

**Can it run in a browser or at the edge?**
`generate()` can; fetching the description needs a key, which does not belong there. Generate at build time.

**Which kernels are supported?**
`contentClasses` exists from Exponential 6.0.15 (2026-12-03). Older kernels with `exp:graphql:schema --format=summary`
work through `--input`.

**One module for several siteaccesses?**
Only if their schemas are identical; otherwise one per siteaccess.

**How do I add a type for a datatype of my own extension?**
See [maintainers.md](maintainers.md#adding-a-value-type-or-a-datatype).

**Is it free?**
Yes: MIT, GNU LGPL v2.1 or later, or GNU GPL v2.0 or later, at your choice (see [LICENSING.md](../LICENSING.md)).
