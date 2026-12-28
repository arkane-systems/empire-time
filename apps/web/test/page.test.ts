import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { FACES } from "../src/faces/index.ts";
import { readouts } from "../src/readouts.ts";
import { stateAt } from "../src/state.ts";

const page = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const styles = readFileSync(new URL("../public/style.css", import.meta.url), "utf8");
const ids = FACES.map(({ id }) => id);
const all = (pattern: RegExp): string[] => [...page.matchAll(pattern)].map(([, found = ""]) => found);
const sorted = (list: readonly string[]): string[] => [...list].sort();

test("every face can be chosen, and has a key and colours of its own", () => {
  assert.deepEqual(all(/<input type="radio" name="face" value="([^"]+)">/g), ids);
  assert.deepEqual(sorted(all(/<section class="face-key" data-face="([^"]+)"/g)), sorted(ids));
  assert.equal(all(/<html lang="en" data-theme="([^"]+)"/g)[0], ids[0]);
  for (const id of ids) {
    assert.ok(page.includes(`<p data-face="${id}">Lettering in `), `the lettering of ${id} is credited`);
    assert.ok(styles.includes(`[data-theme="${id}"] [data-face]:not([data-face~="${id}"])`), `${id} hides the rest`);
    assert.ok(id === ids[0] || styles.includes(`:root[data-theme="${id}"] {`), `${id} has colours`);
  }
});

test("every readout has a place on the page, and every place a readout", () => {
  const local = { date: new Intl.DateTimeFormat("en"), time: new Intl.DateTimeFormat("en") };
  const written = Object.keys(readouts(stateAt(0), local));
  assert.deepEqual(sorted([...new Set(all(/data-readout="([^"]+)"/g))]), sorted(written));
});

test("nothing on the page is a size container", () => {
  // Safari loses the reader's place when text in one changes, and the clock changes its text every pulse.
  assert.doesNotMatch(styles, /container(-type|-name)?\s*:|@container|\dcq[a-z]+/);
});

test("the page names no face that there is not", () => {
  const named = new Set(all(/data-face="([^"]+)"/g).flatMap((list) => list.split(" ")));
  assert.deepEqual(sorted([...named]), sorted(ids));
});

/** Runs the script in the page's head, and says which face it settles on. */
const settle = (search: string, storage: () => { getItem: (key: string) => string | null }): string => {
  const [script = ""] = all(/<script>([\s\S]*?)<\/script>/g);
  assert.ok(script.length > 0);
  const root = { dataset: { theme: ids[0] ?? "" } };
  const context = { location: { search }, document: { documentElement: root }, URLSearchParams };
  Object.defineProperty(context, "localStorage", { get: storage });
  runInNewContext(script, context);
  return root.dataset.theme;
};
const remembering = (face: string | null) => () => ({
  getItem: (key: string) => (key === "empire-time-face" ? face : null),
});

test("the address decides the face, then the last choice, then the water garden", () => {
  for (const id of ids) {
    assert.equal(settle(`?face=${id}`, remembering("wireless")), id);
    assert.equal(settle("", remembering(id)), id);
  }
  assert.equal(settle("", remembering(null)), "water-garden");
  assert.equal(settle("?face=sundial", remembering("lift-lobby")), "lift-lobby");
  assert.equal(settle("?face=sundial", remembering("hourglass")), "water-garden");
});

test("a reader who keeps no storage still gets a clock", () => {
  const refuse = () => {
    throw new Error("Storage is not allowed.");
  };
  assert.equal(settle("", refuse), "water-garden");
  assert.equal(settle("?face=weavespider", refuse), "weavespider");
});
