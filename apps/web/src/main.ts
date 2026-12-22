import { ImperialInstant, MOMENTS_PER_PULSE } from "@arkane-systems/empire-time";
import { hourStrip } from "./hour-strip.ts";
import { moonPath } from "./moon.ts";
import { readouts } from "./readouts.ts";
import { stateOf } from "./state.ts";

const element = (id: string): Element => {
  const found = document.getElementById(id);
  if (found === null) {
    throw new Error(`The page has no element called ${id}.`);
  }
  return found;
};
const setText = (node: Element, text: string): void => {
  if (node.textContent !== text) {
    node.textContent = text;
  }
};

const still = matchMedia("(prefers-reduced-motion: reduce)");
const local = new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeStyle: "medium" });
let last = -1;

const draw = (): void => {
  // The time comes from the system clock on every repaint, never from counting, so it cannot drift.
  const instant = ImperialInstant.now();
  const tick = still.matches ? Math.floor(instant.moments / MOMENTS_PER_PULSE) : instant.moments;
  if (tick !== last) {
    last = tick;
    const state = stateOf(instant);
    for (const [name, text] of Object.entries(readouts(state, { moments: !still.matches, local }))) {
      setText(element(name), text);
    }
    element("moon-lit").setAttribute("d", moonPath(state.moon.phase, 40));
    const strip = hourStrip(state);
    element("strip-now").setAttribute("transform", `translate(${strip.x} ${strip.y})`);
    setText(element("strip-name"), strip.name);
    setText(element("strip-peak"), strip.peak);
  }
  requestAnimationFrame(draw);
};
draw();
