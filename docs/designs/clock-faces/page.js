// Runs the three faces from one clock, which can be set and sped up.
import { ImperialInstant, isLeapYear, MOMENTS_PER_CYCLE, WATCHES, HOURS, WEEKDAYS } from "./empire-time/index.js";
import { deco } from "./deco.js";
import { pace } from "./kit.js";
import { nouveau } from "./nouveau.js";
import { streamline } from "./streamline.js";

const $ = (id) => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)");

// Where the clock was set, and when. A null `from` follows the system clock.
const clock = { from: null, since: 0, speed: 1 };
const reading = () => {
  if (clock.from === null) return ImperialInstant.now();
  const passed = Math.floor(((performance.now() - clock.since) * clock.speed * 648) / 40625);
  return ImperialInstant.fromMoments(clock.from + passed);
};
const set = (instant, speed = clock.speed) => {
  clock.from = instant.moments;
  clock.since = performance.now();
  clock.speed = speed;
};

/** Everything a face needs, worked out once for all three. */
const stateOf = (instant) => {
  const f = instant.toFields();
  const cycle = (instant.moments - instant.cycle * MOMENTS_PER_CYCLE) / MOMENTS_PER_CYCLE;
  const night = cycle >= 0.5;
  const half = (cycle % 0.5) * 2;
  const count = night ? WATCHES.length : HOURS.length;
  const leap = isLeapYear(f.year);
  return {
    f, cycle, night, half, leap,
    index: Math.floor(half * count),
    unit: (half * count) % 1,
    pulse: (f.pulse + f.moment / 12) / 72,
    weekday: f.weekday === null ? -1 : WEEKDAYS.indexOf(f.weekday),
    // The day of the year as it would be without Calibration Day.
    place: leap && f.dayOfYear > 168 ? f.dayOfYear - 1 : f.dayOfYear,
    moon: instant.toMoonPhase(),
  };
};

const today = (time) => () => {
  const long = ImperialInstant.now().toLongString();
  return ImperialInstant.parseLong(long.slice(0, long.lastIndexOf(", ") + 2) + time);
};
const on = (text) => () => ImperialInstant.parseLong(text);
const PRESETS = [
  ["Now", null],
  ["Dawn", today("Mistful←0:00.0")],
  ["Noon", today("Interlude←0:00.0")],
  ["Falling", today("Courtly→12:22.0")],
  ["Dusk", today("Twilight→1:60.0")],
  ["Midnight", today("Highnight←0:00.0")],
  ["Deep night", today("Moonheight→40:10.0")],
  ["Midyear’s Day", on("8161, Midyear's Day, Highmorn←20:15.0")],
  ["Calibration Day", on("8163, Calibration Day, Waterclock→30:40.0")],
  ["Yearsend Day", on("8161, Yearsend Day, Candleglass←64:30.0")],
  ["Yearsdawn Day", on("8162, Yearsdawn Day, Mistful→27:05.0")],
];
$("presets").innerHTML = PRESETS.map(([name], i) => `<button type="button" id="set${i}" aria-pressed="${!i}">${name}</button>`).join("");
const press = (i) => PRESETS.forEach((_, k) => $(`set${k}`).setAttribute("aria-pressed", String(k === i)));
PRESETS.forEach(([, make], i) => {
  $(`set${i}`).addEventListener("click", () => {
    $("speed").value = "1";
    clock.speed = 1;
    if (make) set(make());
    else clock.from = null;
    press(i);
  });
});
$("speed").addEventListener("change", () => {
  set(reading(), Number($("speed").value));
  press(-1);
});
$("turn").addEventListener("input", () => {
  set(ImperialInstant.fromMoments(reading().cycle * MOMENTS_PER_CYCLE + Number($("turn").value)));
  press(-1);
});

const faces = [["nouveau", nouveau], ["deco", deco], ["streamline", streamline]].map(([id, build]) => {
  const svg = document.querySelector(`#${id} svg`);
  return { svg, draw: build(svg), seen: true };
});
const watcher = new IntersectionObserver((entries) => {
  for (const entry of entries) faces.find((face) => face.svg === entry.target).seen = entry.isIntersecting;
});
for (const face of faces) watcher.observe(face.svg);

let last = null;
let easing = false;
let before = 0;
const frame = (time = 0) => {
  pace.step = 1 - Math.exp(-Math.min(250, time - before) / 130);
  before = time;
  const instant = reading();
  // Nothing changes within a moment, and with reduced motion nothing within a pulse.
  const key = still.matches ? Math.floor(instant.moments / 12) : instant.moments;
  if (key !== last || easing) {
    last = key;
    const s = stateOf(instant);
    easing = false;
    for (const { svg, draw, seen } of faces) {
      if (!seen) continue;
      easing = draw(s, !still.matches && clock.speed === 1) || easing;
      const label = `Clock face showing ${instant.toLongString({ weekday: true, precision: "minute" })}`;
      if (svg.getAttribute("aria-label") !== label) svg.setAttribute("aria-label", label);
    }
    $("now").textContent = instant.toLongString({ weekday: true, precision: "pulse" });
    if (document.activeElement !== $("turn")) $("turn").value = String(Math.floor(s.cycle * MOMENTS_PER_CYCLE));
  }
  requestAnimationFrame(frame);
};
document.fonts.ready.then(() => requestAnimationFrame(frame));
// For checking the faces from a script.
window.clockFaces = { set, reading, ImperialInstant };
