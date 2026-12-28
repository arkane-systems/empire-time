import type { Face } from "./faces/face.ts";
import { FACES } from "./faces/index.ts";
import { hourStrip } from "./hour-strip.ts";
import { moonPath } from "./moon.ts";
import { readouts } from "./readouts.ts";
import { type ClockState, stateAt } from "./state.ts";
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

/** The parts of the page that belong to some faces and not to others. */
const partsOfFaces = [...document.querySelectorAll<HTMLElement>("[data-face]")];
const belongsTo = (part: HTMLElement, { id }: Face): boolean => part.dataset.face?.split(" ").includes(id) ?? false;

/** The face that the address asks for, such as `?face=weavespider`, if the page has a key to it. */
const chooseFace = (): Face => {
  const asked = new URLSearchParams(location.search).get("face");
  const explained = FACES.filter((each) =>
    partsOfFaces.some((part) => part.classList.contains("face-key") && belongsTo(part, each)),
  );
  const chosen = explained.find(({ id }) => id === asked) ?? explained[0];
  if (chosen === undefined) {
    throw new Error("The page has no clock face.");
  }
  return chosen;
};
const chosen = chooseFace();
document.documentElement.dataset.theme = chosen.id;
for (const part of partsOfFaces) {
  part.hidden = !belongsTo(part, chosen);
}

const face = document.getElementById("face");
if (face === null) {
  throw new Error("The page has no place for a clock face.");
}
face.classList.add(chosen.id);
const moveFace = chosen.draw(face);
const readoutPlaces = [...document.querySelectorAll<HTMLElement>("[data-readout]")];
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
  const texts = readouts(state, local);
  for (const place of readoutPlaces) {
    if (!isSelected(place)) {
      setText(place, texts[place.dataset.readout ?? ""] ?? "");
    }
  }
  const label = chosen.describe(state);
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
  const state = stateAt(Date.now());
  const { moments } = state.instant;
  const { pulses } = state.weave;
  if (pulses !== lastPulse || (!still.matches && (moments !== lastMoment || settling))) {
    drawFace(state, now);
    if (pulses !== lastPulse) {
      drawText(state);
    }
    lastMoment = moments;
    lastPulse = pulses;
  }
  requestAnimationFrame(draw);
};
// At once, rather than on the next repaint, which a page in the background may not have for some time.
draw(performance.now());
