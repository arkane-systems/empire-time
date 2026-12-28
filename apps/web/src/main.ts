import type { Face, MoveFace } from "./faces/face.ts";
import { FACES } from "./faces/index.ts";
import { hourStrip } from "./hour-strip.ts";
import { moonPath } from "./moon.ts";
import { keepCopy } from "./offline.ts";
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
/** Changes the words of an element. The text that is there is kept and altered, so that there is always some. */
const setText = (node: Element, text: string): void => {
  const [only, ...others] = node.childNodes;
  if (only instanceof Text && others.length === 0) {
    if (only.data !== text) {
      only.data = text;
    }
  } else {
    node.textContent = text;
  }
};
/** Whether the reader has selected some of an element. Changing its text would undo the selection before it was copied. */
const isSelected = (node: Element): boolean => {
  const selection = document.getSelection();
  return selection !== null && !selection.isCollapsed && selection.containsNode(node, true);
};

const still = matchMedia("(prefers-reduced-motion: reduce)");
const local = {
  date: new Intl.DateTimeFormat(undefined, { dateStyle: "long" }),
  time: new Intl.DateTimeFormat(undefined, { timeStyle: "medium" }),
};

const root = document.documentElement;
const box = document.getElementById("face");
const choices = document.querySelector<HTMLFormElement>("#faces");
if (box === null || choices === null) {
  throw new Error("The page has no place for a clock face.");
}
const readoutPlaces = [...document.querySelectorAll<HTMLElement>("[data-readout]")];
const faceCalled = (id: string | undefined): Face => {
  const found = FACES.find((each) => each.id === id) ?? FACES[0];
  if (found === undefined) {
    throw new Error("There are no clock faces.");
  }
  return found;
};

const tip = document.getElementById("tip");
if (tip !== null) {
  showTips(box, tip);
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

let face = faceCalled(root.dataset.theme);
let moveFace: MoveFace = () => false;
/** Puts a face on the page, with its own words and colours. The style sheet does the rest. */
const showFace = (next: Face): void => {
  box.classList.replace(face.id, next.id) || box.classList.add(next.id);
  face = next;
  root.dataset.theme = face.id;
  box.replaceChildren();
  moveFace = face.draw(box);
  if (tip !== null) {
    tip.hidden = true;
  }
  const page = getComputedStyle(root).getPropertyValue("--page").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", page);
  // So that the next repaint draws everything, whatever was there before.
  lastPulse = -1;
};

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
  const label = face.describe(state);
  if (box.getAttribute("aria-label") !== label) {
    box.setAttribute("aria-label", label);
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

showFace(face);
for (const choice of choices.querySelectorAll<HTMLInputElement>("input")) {
  choice.checked = choice.value === face.id;
}
choices.hidden = false;
choices.addEventListener("change", (event) => {
  if (!(event.target instanceof HTMLInputElement)) {
    return;
  }
  showFace(faceCalled(event.target.value));
  // The address now leads here, for whoever is sent it. It takes the place of the old one, so that Back leaves the page.
  const address = new URL(location.href);
  address.searchParams.set("face", face.id);
  history.replaceState(history.state, "", address);
  try {
    localStorage.setItem("empire-time-face", face.id);
  } catch {
    // The reader keeps no storage. The choice lasts as long as the page.
  }
});
// At once, rather than on the next repaint, which a page in the background may not have for some time.
draw(performance.now());
keepCopy();
