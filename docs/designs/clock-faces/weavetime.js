// Runs the web from a clock that can be set, slowed and sped up.
import { ImperialInstant, MOMENTS_PER_PULSE } from "./empire-time/index.js";
import { web } from "./web.js";

const $ = (id) => document.getElementById(id);
const PULSE = 325 / 432;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const draw = web($("face"));

/** Pulses since the epoch, with the part of one that has passed. A pulse is 13,000/17.28 ms, so the cycle is split off first. */
const pulsesAt = (ms) => {
  const passed = ms + 252815036127000;
  const cycle = Math.floor(passed / 93600000);
  // The part of a pulse is cut to 1/4096, so that adding the cycles cannot round it up to the next.
  return cycle * 124416 + Math.floor((((passed - cycle * 93600000) * 432) / 325000) * 4096) / 4096;
};
/** What the face needs: the four groups, and the part of a pulse. */
const stateAt = (pulses) => {
  const whole = Math.floor(pulses);
  const instant = ImperialInstant.fromMoments(whole * MOMENTS_PER_PULSE);
  return { instant, weavetime: instant.toWeavetimeString().split(".").map(Number), part: pulses - whole };
};

// Where the clock was set, and when. A null `from` follows the system clock.
const clock = { from: null, since: 0, speed: 1 };
const reading = () => (clock.from === null ? pulsesAt(Date.now()) : clock.from + ((performance.now() - clock.since) / 1000 / PULSE) * clock.speed);
const set = (pulses, speed = clock.speed) => Object.assign(clock, { from: pulses, since: performance.now(), speed });

const LEAD = 5;
const next = (length) => (Math.floor(reading() / length) + 1) * length - LEAD;
const PRESETS = {
  now: () => {
    clock.from = null;
    clock.speed = 1;
    $("speed").value = "1";
  },
  web: () => set(next(1728)),
  dawn: () => set(next(1728 * 72)),
  mega: () => set(next(1728 * 1728)),
  sleep: () => set(reading() + 600 / PULSE),
};
for (const button of document.querySelectorAll("[data-set]")) button.addEventListener("click", PRESETS[button.dataset.set]);
$("speed").addEventListener("change", () => set(reading(), Number($("speed").value)));

const show = (pulses, alive) => {
  const state = stateAt(pulses);
  draw(state, alive);
  const text = state.instant.toLongString({ weekday: true, precision: "pulse" });
  if ($("ist").textContent !== text) $("ist").textContent = text;
};
let last = -1;
const frame = () => {
  const pulses = reading();
  if (!still.matches || Math.floor(pulses) !== last) show(pulses, !still.matches && clock.speed <= 4);
  last = Math.floor(pulses);
  requestAnimationFrame(frame);
};

const asked = new URLSearchParams(location.search);
const at = asked.get("at") ?? "now";
const start = at === "now" ? null : ImperialInstant.parseWeavetime(at).moments / MOMENTS_PER_PULSE;
await document.fonts.load('400 79px "Jura"');
if (asked.has("run") || asked.has("still")) {
  document.body.className = "bare";
  const from = start ?? pulsesAt(Date.now());
  const length = Number(asked.get("run") ?? 0);
  // As if at 60 frames a second, so that whatever depends on what came before is right.
  const frames = Math.ceil(length * PULSE * 60);
  for (let i = 0; i <= frames; i++) show(from + (frames ? (length * i) / frames : 0), true);
} else {
  if (start !== null) set(start);
  requestAnimationFrame(frame);
}
// For checking the face from a script.
window.webClock = { draw, set, reading, pulsesAt, stateAt, ImperialInstant };
