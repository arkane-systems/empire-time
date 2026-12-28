// Puts the page together in dist/, after tsc has written dist/js. There is no
// bundler: the browser loads the modules as they are, and the import map in
// index.html says where the library is. Every path is relative.
import { cp, mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const packageFile = (path) => fileURLToPath(new URL(path, import.meta.resolve("@arkane-systems/empire-time")));

await mkdir(here("dist/fonts"), { recursive: true });
await cp(here("public"), here("dist"), { recursive: true });

await mkdir(here("dist/empire-time"), { recursive: true });
for (const file of await readdir(packageFile("."))) {
  if (/\.js(\.map)?$/.test(file)) {
    await cp(packageFile(file), here(`dist/empire-time/${file}`));
  }
}

const FONTS = [
  ["federo", "federo-latin-400-normal"],
  ["josefin-sans", "josefin-sans-latin-400-normal"],
  ["josefin-sans", "josefin-sans-latin-600-normal"],
  ["poiret-one", "poiret-one-latin-400-normal"],
  ["righteous", "righteous-latin-400-normal"],
  ["yellowtail", "yellowtail-latin-400-normal"],
  ["jura", "jura-latin-400-normal"],
  ["jura", "jura-latin-500-normal"],
  ["jura", "jura-latin-600-normal"],
];
for (const [family, file] of FONTS) {
  const folder = fileURLToPath(new URL(".", import.meta.resolve(`@fontsource/${family}/package.json`)));
  await cp(`${folder}files/${file}.woff2`, here(`dist/fonts/${file}.woff2`));
  // The licence must travel with the fonts.
  await cp(`${folder}LICENSE`, here(`dist/fonts/${family}-LICENSE.txt`));
}
