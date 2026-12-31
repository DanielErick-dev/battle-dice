// Writes src/lib/api/rest.ts from contracts/rest.schema.json (the backend's); `--check` only fails when it is stale.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SCHEMA_PATH = fileURLToPath(new URL("../../../contracts/rest.schema.json", import.meta.url));
const TYPES_PATH = fileURLToPath(new URL("../../src/lib/api/rest.ts", import.meta.url));

/** A JSON Schema as Pydantic writes it, as a TypeScript type. */
export function typeOf(schema) {
  if (schema.$ref) return schema.$ref.split("/").at(-1);
  if (schema.anyOf) return schema.anyOf.map(typeOf).join(" | ");
  if ("const" in schema) return JSON.stringify(schema.const);
  if (schema.enum) return schema.enum.map((value) => JSON.stringify(value)).join(" | ");
  switch (schema.type) {
    case "array": {
      const item = typeOf(schema.items);
      return item.includes(" ") ? `(${item})[]` : `${item}[]`;
    }
    case "integer":
    case "number":
      return "number";
    case "string":
    case "boolean":
    case "null":
      return schema.type;
    case "object":
      return "Record<string, unknown>";
    case undefined:
      return "unknown";
    default:
      throw new Error(`No TypeScript type for ${JSON.stringify(schema)}`);
  }
}

export function restTypes({ schemas }) {
  const types = Object.entries(schemas).map(([name, schema]) => {
    if (!schema.properties) return `export type ${name} = ${typeOf(schema)};`;
    const required = new Set(schema.required);
    const fields = Object.entries(schema.properties).map(
      ([field, value]) => `  ${field}${required.has(field) ? "" : "?"}: ${typeOf(value)};`,
    );
    return [`export interface ${name} {`, ...fields, "}"].join("\n");
  });
  return `// Generated from the backend's schemas by \`npm run rest-types\`: don't edit.\n\n${types.join("\n\n")}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const types = restTypes(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));
  if (!process.argv.includes("--check")) writeFileSync(TYPES_PATH, types);
  else if (readFileSync(TYPES_PATH, "utf8") !== types) {
    console.error("src/lib/api/rest.ts is stale: run `npm run rest-types` and commit it.");
    process.exit(1);
  }
}
