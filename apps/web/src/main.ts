import { ImperialInstant, MOMENTS_PER_PULSE } from "@arkane-systems/empire-time";
import { waterGarden } from "./faces/water-garden.ts";
import { hourStrip } from "./hour-strip.ts";
import { moonPath } from "./moon.ts";
import { readouts } from "./readouts.ts";
import { type ClockState, stateOf } from "./state.ts";
import { showTips } from "./tips.ts";
import { YEAR } from "./year.ts";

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
/** Whether the reader has selected some of an element. Changing its text would undo the selection before it was copied. */
const isSelected = (node: Element): boolean => {
  const selection = document.getSelection();
  return selection !== null && !selection.isCollapsed && selection.containsNode(node, true);
};

const still = matchMedia("(prefers-reduced-motion: reduce)");
const local = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeStyle: "medium" });
const findFace = (): SVGSVGElement => {
  const found = document.querySelector<SVGSVGElement>("svg#face");
  if (found === null) {
    throw new Error("The page has no clock face.");
  }
  return found;
};
const face = findFace();
face.classList.add(waterGarden.id);
const moveFace = waterGarden.draw(face);
const tip = document.getElementById("tip");
if (tip !== null) {
  showTips(face, tip);
}

element("year").replaceChildren(
  ...YEAR.map(({ name, meaning }) => {
    const item = document.createElement("li");
    const label = document.createElement("b");
    label.textContent = name;
    item.append(label, meaning === null ? "" : ` ${meaning}`);
    item.className = meaning === null ? "outside" : "month";
    return item;
  }),
);

/** How quickly a part of the clock settles after a jump, in milliseconds. */
const SETTLING = 130;

let lastMoment = -1;
let lastPulse = -1;
let settling = false;
let before = 0;

/** The face, which moves by moments, or by pulses when motion is reduced. */
const drawFace = (state: ClockState, now: number): void => {
  const ease = still.matches ? 1 : 1 - Math.exp(-Math.min(250, now - before) / SETTLING);
  before = now;
  settling = moveFace(state, ease);
};

/** Everything in words, and the smaller drawings, which change no more than once a pulse. */
const drawText = (state: ClockState): void => {
  for (const [name, text] of Object.entries(readouts(state, local))) {
    const readout = element(name);
    if (!isSelected(readout)) {
      setText(readout, text);
    }
  }
  const label = `An ornate clock face showing ${state.instant.toLongString({ weekday: true, precision: "minute" })}`;
  if (face.getAttribute("aria-label") !== label) {
    face.setAttribute("aria-label", label);
  }
  element("moon-lit").setAttribute("d", moonPath(state.moon.phase, 40));
  const strip = hourStrip(state);
  element("strip-now").setAttribute("transform", `translate(${strip.x} ${strip.y})`);
  setText(element("strip-name"), strip.name);
  setText(element("strip-peak"), strip.peak);
};

const draw = (now: number): void => {
  // The time comes from the system clock on every repaint, never from counting, so it cannot drift.
  const instant = ImperialInstant.now();
  const pulse = Math.floor(instant.moments / MOMENTS_PER_PULSE);
  const moved = !still.matches && (instant.moments !== lastMoment || settling);
  if (moved || pulse !== lastPulse) {
    const state = stateOf(instant);
    drawFace(state, now);
    if (pulse !== lastPulse) {
      drawText(state);
    }
    lastMoment = instant.moments;
    lastPulse = pulse;
  }
  requestAnimationFrame(draw);
};
// At once, rather than on the next repaint, which a page in the background may not have for some time.
draw(performance.now());
