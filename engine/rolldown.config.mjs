import { fileURLToPath } from "node:url";

// One self-contained file: the rules come from frontend/src, so the container needs no node_modules.
export default {
  input: "src/server.ts",
  platform: "node",
  resolve: { alias: { "@": fileURLToPath(new URL("../frontend/src", import.meta.url)) } },
  output: { file: "dist/server.mjs", format: "esm" },
};
