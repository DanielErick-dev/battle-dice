import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { CHARACTER_IDS } from "..";
import { PROPS, type PropId } from "./props";
import { rosterProps } from "./rosterProps";

const CHARACTERS_DIR = path.resolve("src/features/characters");
/** Not a character's: what all of them share. */
const SHARED = ["core", "shared", "sheets", "accessories"];
/** Only their entrances on the menu show these. */
const MENU_ONLY: readonly PropId[] = ["enchantressHandbag", "skull", "skeleton"];

function sources(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes(".test."))
    .map((file) => readFileSync(path.join(folder, file), "utf8"));
}

it("every prop a character's code draws is fetched ahead: forgotten, it would stall the match when first shown", () => {
  const drawn = readdirSync(CHARACTERS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !SHARED.includes(entry.name))
    .flatMap(({ name }) => sources(path.join(CHARACTERS_DIR, name)));
  const used = (Object.keys(PROPS) as PropId[]).filter((id) =>
    drawn.some((source) => source.includes(`"${id}"`) || source.includes(`PROPS.${id}`)),
  );
  const listed = new Set<PropId>([...rosterProps(CHARACTER_IDS), ...MENU_ONLY]);
  expect(used.length).toBeGreaterThan(20);
  expect(used.filter((id) => !listed.has(id))).toEqual([]);
});
