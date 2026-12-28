// Puts the page together in dist/, after tsc has written dist/js. There is no
// bundler: the browser loads the modules as they are, and the import map in
// index.html says where the library is. Every path is relative.
//
// `node build.mjs clean` takes away what was built before, so that nothing old is published.
import { createHash } from "node:crypto";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const packageFile = (path) => fileURLToPath(new URL(path, import.meta.resolve("@arkane-systems/empire-time")));

if (process.argv[2] === "clean") {
  await rm(here("dist"), { recursive: true, force: true });
  process.exit();
}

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

// The worker that keeps a copy on the reader's device is told what to keep: all that the page can ask for, which is
// everything but the licences and what is only for debugging. Its version is made from the files themselves.
const kept = (await readdir(here("dist"), { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll("\\", "/").slice(here("dist/").length))
  .filter((file) => !/\.(map|txt)$/.test(file))
  .sort();
const worker = await readFile(here("worker.js"), "utf8");
const version = createHash("sha256").update(worker);
for (const file of kept) {
  version.update(file).update(await readFile(here(`dist/${file}`)));
}
// The page is asked for by its folder, and not by name.
const files = kept.map((file) => (file === "index.html" ? "./" : `./${file}`));
await writeFile(
  here("dist/worker.js"),
  `const VERSION = "${version.digest("hex").slice(0, 16)}";\nconst FILES = ${JSON.stringify(files)};\n${worker}`,
);
