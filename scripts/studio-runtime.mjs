import { copyFileSync, mkdirSync } from "node:fs";
const dir = "public/runtime";
mkdirSync(dir, { recursive: true });
copyFileSync(
  "node_modules/@wllama/wllama/esm/wasm/wllama.wasm",
  dir + "/wllama.wasm",
);
copyFileSync("node_modules/@wllama/wllama/LICENCE", dir + "/LICENCE.txt");
for (const font of ["dm-sans", "fraunces"]) {
  copyFileSync(
    "node_modules/@fontsource-variable/" + font + "/LICENSE",
    dir + "/" + font + "-OFL.txt",
  );
}
copyFileSync("node_modules/lucide-react/LICENSE", dir + "/lucide.txt");
