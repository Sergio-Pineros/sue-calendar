import { copyFileSync, mkdirSync } from "node:fs";
const dir = "public/runtime";
mkdirSync(dir, { recursive: true });
copyFileSync(
  "node_modules/@wllama/wllama/esm/wasm/wllama.wasm",
  dir + "/wllama.wasm",
);
copyFileSync("node_modules/@wllama/wllama/LICENCE", dir + "/LICENCE.txt");
