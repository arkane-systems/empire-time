import { ImperialInstant, MOMENTS_PER_PULSE } from "@arkane-systems/empire-time";
import { waterGarden } from "./faces/water-garden.ts";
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
const local = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeStyle: "medium" });
const face = document.querySelector<SVGSVGElement>("svg#face");
if (face === null) {
  throw new Error("The page has no clock face.");
}
face.classList.add(waterGarden.id);
const moveFace = waterGarden.draw(face);
/** How quickly a part of the clock settles after a jump, in milliseconds. */
const SETTLING = 130;

let last = -1;
let settling = false;
let before = 0;

const draw = (now: number): void => {
  // The time comes from the system clock on every repaint, never from counting, so it cannot drift.
  const instant = ImperialInstant.now();
  const tick = still.matches ? Math.floor(instant.moments / MOMENTS_PER_PULSE) : instant.moments;
  if (tick !== last || settling) {
    last = tick;
    const ease = still.matches ? 1 : 1 - Math.exp(-Math.min(250, now - before) / SETTLING);
    before = now;
    const state = stateOf(instant);
    settling = moveFace(state, ease);
    for (const [name, text] of Object.entries(readouts(state, { moments: !still.matches, local }))) {
      setText(element(name), text);
    }
    const label = `An ornate clock face showing ${instant.toLongString({ weekday: true, precision: "minute" })}`;
    if (face.getAttribute("aria-label") !== label) {
      face.setAttribute("aria-label", label);
    }
    element("moon-lit").setAttribute("d", moonPath(state.moon.phase, 40));
    const strip = hourStrip(state);
    element("strip-now").setAttribute("transform", `translate(${strip.x} ${strip.y})`);
    setText(element("strip-name"), strip.name);
    setText(element("strip-peak"), strip.peak);
  }
  requestAnimationFrame(draw);
};
requestAnimationFrame(draw);
