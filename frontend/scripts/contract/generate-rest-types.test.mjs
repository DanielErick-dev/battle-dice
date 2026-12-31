import { expect, it } from "vitest";
import { restTypes } from "./generate-rest-types.mjs";

it("writes what Pydantic describes as TypeScript", () => {
  const schemas = {
    Mood: { type: "string", enum: ["calm", "wild"] },
    Seat: {
      type: "object",
      required: ["name", "moods"],
      properties: {
        name: { anyOf: [{ type: "string" }, { type: "null" }] },
        moods: { type: "array", items: { $ref: "#/components/schemas/Mood" } },
        sizes: { type: "array", items: { anyOf: [{ type: "integer" }, { type: "null" }] } },
      },
    },
  };
  expect(restTypes({ schemas })).toContain(`export type Mood = "calm" | "wild";

export interface Seat {
  name: string | null;
  moods: Mood[];
  sizes?: (number | null)[];
}`);
});
