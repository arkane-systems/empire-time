// The wireless: Streamline Moderne, in chrome and Bakelite. One of the designs that are kept in docs/designs/clock-faces.
// The minute is a rocket, up from its pad to the name of the hour and down again, and the date is tuned in on a scale.
import { HOURS, MONTHS, WATCHES, WEEKDAYS } from "@arkane-systems/empire-time";
import { moonPath } from "../moon.ts";
import type { ClockState } from "../state.ts";
import { describe, YEAR } from "../year.ts";
import type { Face, MoveFace } from "./face.ts";
import {
  arcText,
  at,
  disc,
  divisions,
  isBelow,
  label,
  metal,
  mix,
  parts,
  range,
  ring,
  round,
  type Stop,
  sector,
  setAttribute,
  spokes,
  stops,
  Turner,
} from "./kit.ts";
import { minuteNumbers, WEEK_PLACES, WEEKDAY_PLACES } from "./shared-places.ts";
import { CALIBRATION, placesOf, ROCKET_ARC, SCALE, scaleOf } from "./wireless-places.ts";

const PETROL = "#173c40";
const IVORY = "#fbf3dc";
const RED = "#b83320";
const STEEL = "#59656d";
const CREAM = "#fff3cd";
const SCALE_INK = "#5a2a10";
const SPARKS = "✦ ✦ ✦";
/** How far out the rocket flies. */
const FLIGHT = 168;

/** The top and the foot of the sky through the cycle, from dawn to dawn. */
const SKY: readonly { at: number; top: string; low: string }[] = [
  { at: 0, top: "#5c7fae", low: "#ffc49a" },
  { at: 0.05, top: "#4aa3c7", low: "#ffe6b5" },
  { at: 0.25, top: "#2f9fc4", low: "#c4ecdf" },
  { at: 0.44, top: "#4a9cc0", low: "#ffe0a3" },
  { at: 0.5, top: "#4a3f86", low: "#ff8a5c" },
  { at: 0.55, top: "#1b1f55", low: "#8a3f78" },
  { at: 0.75, top: "#0a1036", low: "#243a78" },
  { at: 0.95, top: "#1f2f6a", low: "#9a7aa0" },
  { at: 1, top: "#5c7fae", low: "#ffc49a" },
];
export const skyOf = (cycle: number): { top: string; low: string } => {
  const next = Math.max(
    1,
    SKY.findIndex((row) => cycle <= row.at),
  );
  const [from, to] = SKY.slice(next - 1, next + 1);
  if (from === undefined || to === undefined) {
    throw new RangeError("The cycle runs from 0 to 1.");
  }
  const t = (cycle - from.at) / (to.at - from.at);
  return { top: mix(from.top, to.top, t), low: mix(from.low, to.low, t) };
};

const upright = (id: string, list: readonly Stop[]): string =>
  `<linearGradient id="${id}" x2="0" y2="1">${stops(list)}</linearGradient>`;
const across = (id: string, list: readonly Stop[]): string =>
  `<linearGradient id="${id}">${stops(list)}</linearGradient>`;
const radial = (id: string, list: readonly Stop[]): string =>
  `<radialGradient id="${id}">${stops(list)}</radialGradient>`;

const definitions = (): string => `<defs>
  ${metal("wl-chrome", { dark: "#5d6870", mid: "#aeb9bf", light: "#f6fafb", shine: "#ffffff", turns: 3, offset: 0.08 })}
  ${upright("wl-body", [
    [0, "#2aa79b"],
    [0.5, "#0f7f78"],
    [1, "#07524f"],
  ])}
  ${upright("wl-band", [
    [0, "#ffffff"],
    [0.3, "#c9d2d6"],
    [0.5, "#6d7a82"],
    [0.58, "#eef3f5"],
    [1, "#87949b"],
  ])}
  ${across("wl-hull", [
    [0, "#87949b"],
    [0.35, "#ffffff"],
    [0.7, "#c2ccd1"],
    [1, "#59656d"],
  ])}
  ${across("wl-red", [
    [0, "#8f1d14"],
    [0.4, "#ff6a50"],
    [1, "#a8241a"],
  ])}
  ${upright("wl-scale", [
    [0, "#ffd98c"],
    [0.5, "#fff3cd"],
    [1, "#ffcf78"],
  ])}
  ${upright("wl-glass", [
    [0, "#ffffff", 0.4],
    [0.5, "#ffffff", 0.04],
    [1, "#ffffff", 0],
  ])}
  ${radial("wl-sun", [
    [0, "#fffbe0"],
    [0.7, "#ffdf6b"],
    [1, "#ffb52e"],
  ])}
  ${radial("wl-lamp", [
    [0, "#fff6d0"],
    [0.5, "#ffb040"],
    [1, "#c0430f"],
  ])}
  <linearGradient id="wl-sky" x2="0" y2="1"><stop data-part="sky-top" offset="0"/><stop data-part="sky-low" offset="1"/></linearGradient>
  <clipPath id="wl-port"><circle r="196"/></clipPath>
</defs>`;

const body = (): string => {
  const bars = [196, 216, 236].map((y, i) => {
    const width = 230 - i * 26;
    const bar = (x: number): string =>
      `<rect x="${x}" y="${y}" width="${width}" height="11" rx="5.5" fill="url(#wl-band)"/>`;
    return bar(-496) + bar(496 - width);
  });
  return (
    '<path d="M-496 470V-50C-496 -310 -290 -498 0 -498S496 -310 496 -50V470Q496 496 470 496H-470Q-496 496 -496 470Z" fill="url(#wl-body)"/>' +
    '<path d="M-484 466V-50C-484 -302 -282 -486 0 -486S484 -302 484 -50" fill="none" stroke="#8fe0d3" stroke-width="3" opacity=".55"/>' +
    bars.join("")
  );
};

const rings = (): string => {
  const weekdays = range(WEEKDAY_PLACES, (i) => {
    const name = WEEKDAYS[i] ?? SPARKS;
    return `<g fill="${i >= WEEKDAY_PLACES - 2 ? RED : PETROL}">${arcText(name, 351.5, (i * 360) / WEEKDAY_PLACES, 26, { span: 18 })}</g>`;
  });
  const weeks = ["First week", "Second week", "Third week", "Fourth week"].map((name, i) =>
    arcText(name, 307.5, (i * 360) / WEEK_PLACES, 24, { span: 36 }),
  );
  const bars = range(WEEK_PLACES, (i) => sector(326, 289, i * 72 + 35.2, i * 72 + 36.8)).join("");
  const between = divisions(WEEKDAY_PLACES).map((angle) => angle + 18);
  return (
    disc(388, "#05403d", 'opacity="0.5"', [0, 10]) +
    ring(384, 270, "url(#wl-chrome)") +
    ring(372, 331, IVORY, `stroke="${STEEL}" stroke-width="2"`) +
    ring(326, 289, RED, `stroke="${STEEL}" stroke-width="2"`) +
    `<g data-part="weekdays">${weekdays.join("")}<path d="${spokes(372, 331, between)}" stroke="${STEEL}" stroke-width="3"/></g>` +
    // The fifth place carries the name of a day that is in no month.
    `<g data-part="weeks" fill="#fff3d6">${weeks.join("")}${arcText(SPARKS, 307.5, 288, 18.5, { span: 36, part: "own" })}<path d="${bars}" fill="${IVORY}"/></g>`
  );
};

/** The 72 lamps that count the pulses, and the ring of hours or watches inside them. */
const hours = (): string => {
  const lamps = range(72, (i) => disc(4.2, "none", `data-part="lamp${i}"`, at(276, i * 5)));
  const names = (list: typeof HOURS | typeof WATCHES, size: number, colour: string, line: string): string => {
    const step = 360 / list.length;
    const words = list.map(({ name }, i) => {
      const middle = (i + 0.5) * step;
      return arcText(name, 226, middle, size, { flip: isBelow(middle), span: step / 2 });
    });
    return `<g fill="${colour}">${words.join("")}</g><path d="${spokes(268, 202, divisions(list.length))}" stroke="${line}" stroke-width="3"/>`;
  };
  return (
    `${disc(284, PETROL)}${lamps.join("")}${ring(268, 202, IVORY, 'data-part="band"')}<path data-part="now"/>` +
    `<g data-part="hours">${names(HOURS, 19.5, PETROL, PETROL)}</g><g data-part="watches">${names(WATCHES, 25, "#e9f2f4", "#9fb7c4")}</g>` +
    // 12 major and 96 minor divisions.
    `<path data-part="minor" d="${spokes(266, 254, divisions(96))}" stroke-width="2"/><path data-part="major" d="${spokes(268, 248, divisions(12))}" stroke-width="5"/>`
  );
};

interface Tower {
  readonly x: number;
  readonly height: number;
  readonly width: number;
}
const TOWERS: readonly Tower[] = [
  { x: -150, height: 40, width: 54 },
  { x: -118, height: 62, width: 40 },
  { x: -86, height: 34, width: 30 },
  { x: -60, height: 88, width: 34 },
  { x: -30, height: 54, width: 30 },
  { x: 26, height: 70, width: 36 },
  { x: 58, height: 40, width: 30 },
  { x: 84, height: 92, width: 32 },
  { x: 114, height: 50, width: 40 },
  { x: 148, height: 30, width: 50 },
];

/** The porthole: the sky, the sun or the moon, and the city that lights up at night. */
const porthole = (): string => {
  const stars = range(30, (i) =>
    disc(1.4 + (i % 3) * 0.8, "#fff", "", at(30 + ((i * 47) % 165), -90 + ((i * 71) % 180))),
  );
  const planet =
    `<g transform="translate(70 -40)"><ellipse rx="26" ry="6" fill="none" stroke="#ffd9a0" stroke-width="3" transform="rotate(-18)"/>${disc(12, "#e2906a")}` +
    '<path d="M-25 7.7A26 6 -18 0 0 25 -8" fill="none" stroke="#ffd9a0" stroke-width="3"/></g>';
  const towers = TOWERS.map(({ x, height, width }) => {
    const [left, right, roof] = [x - width / 2, x + width / 2, 96 - height];
    return `<path d="M${left} 200V${roof + 12}Q${left} ${roof} ${left + 12} ${roof}H${right - 12}Q${right} ${roof} ${right} ${roof + 12}V200Z"/>`;
  });
  const windows = TOWERS.flatMap(({ x, height, width }, tower) =>
    range(Math.floor((height + 6) / 15), (row) =>
      [0, 1]
        .filter((side) => (tower * 3 + row * 2 + side) % 4 !== 0)
        .map(
          (side) =>
            `<rect x="${round(x - width / 2 + 6 + (side * (width - 6)) / 2)}" y="${104 - height + row * 15}" width="${width / 2 - 9}" height="5" rx="2"/>`,
        )
        .join(""),
    ),
  );
  return (
    '<g clip-path="url(#wl-port)"><rect x="-200" y="-200" width="400" height="400" fill="url(#wl-sky)"/>' +
    `<g data-part="stars">${stars.join("")}${planet}</g>` +
    `<g data-part="sky"><g transform="translate(0 -108)"><g data-part="sky-upright"><g data-part="sun">${disc(23, "url(#wl-sun)")}</g>` +
    `<g data-part="night-moon">${disc(22, "#39477a")}<path data-part="moon" fill="#f3f6ff"/></g></g></g></g>` +
    '<path data-part="hills" d="M-200 90Q-140 52 -70 78T60 70T200 84V200H-200Z"/>' +
    `<g data-part="city">${towers.join("")}<path data-part="masts" d="M-60 8V-26M84 4V-34" stroke-width="4"/></g>` +
    `<g data-part="windows" fill="#ffd56a">${windows.join("")}</g>` +
    '<path d="M-200 118H200V200H-200Z" fill="#0c4b49"/><path d="M-200 118H200" stroke="#7fd6c8" stroke-width="3"/></g>'
  );
};

const flight = (): string => {
  const marks = range(9, (i) => {
    const angle = (i / 4 - 1) * ROCKET_ARC;
    const falling = i > 4;
    return (
      disc(i === 4 ? 7 : 4, falling ? "#ffb39f" : "#fff", "", at(FLIGHT, angle)) +
      label("", at(134, angle), 22, {
        fill: falling ? "#ffd9cf" : "#fff",
        part: `minutes${i}`,
        more: 'stroke="#0a1036" stroke-width="4" paint-order="stroke"',
      })
    );
  });
  const rocket =
    '<path d="M-7 27Q-9 44 0 60Q9 44 7 27Z" fill="#ffb52e"/><path d="M-10 14L-23 34L-9 28ZM10 14L23 34L9 28Z" fill="url(#wl-red)"/>' +
    '<path d="M-10 28Q-17 -8 0 -40Q17 -8 10 28Z" fill="url(#wl-hull)" stroke="#3a464d"/><path d="M-9 -20Q-5 -32 0 -40Q5 -32 9 -20Z" fill="url(#wl-red)"/>' +
    `${disc(4.5, "#1b5f6b", 'stroke="#3a464d" stroke-width="1.5"', [0, -6])}<path d="M-2 14H2V36L0 40L-2 36Z" fill="url(#wl-red)"/>`;
  return (
    `<path d="M${at(FLIGHT, -ROCKET_ARC).join(" ")}A${FLIGHT} ${FLIGHT} 0 0 1 ${at(FLIGHT, ROCKET_ARC).join(" ")}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1 8" stroke-linecap="round" opacity=".9"/>` +
    `${marks.join("")}<g data-part="rocket"><g transform="translate(0 -${FLIGHT})"><g data-part="heading">${rocket}</g></g></g>` +
    label("", [0, 152], 26, { part: "sign" })
  );
};

/** The marker of the hour, the glass, and the chrome window over the two rings. */
const front = (): string =>
  ring(204, 196, "url(#wl-chrome)", `stroke="${STEEL}"`) +
  '<g data-part="main-hand"><g transform="translate(0 -263) scale(.55)"><path d="M0 -25L13 6Q9 40 0 47Q-9 40 -13 6Z" fill="url(#wl-red)" stroke="#5a120c" stroke-width="2"/><path d="M0 -17L4 4Q3 26 0 33" fill="none" stroke="#ffd9cf" stroke-width="2"/></g></g>' +
  disc(268, "url(#wl-glass)", 'opacity=".5"') +
  '<path d="M-86 -378Q0 -396 86 -378L77 -285Q0 -297 -77 -285Z" fill="#fff" opacity=".16"/>' +
  '<path d="M-86 -378Q0 -396 86 -378M-77 -285Q0 -297 77 -285M-86 -378L-77 -285M86 -378L77 -285" fill="none" stroke="url(#wl-band)" stroke-width="7" stroke-linecap="round"/>' +
  '<path d="M-13 -400H13L0 -374Z" fill="url(#wl-red)" stroke="#5a120c"/>';

/** The tuning scale: the whole of a leap year in a straight line. */
const scale = (): string => {
  const days = range(334, (i) => `M${round(scaleOf(i + 1))} 394v8`).join("");
  const months = SCALE.filter(({ month }) => month);
  const names = months.map(
    ({ name, from, to }, i) =>
      `<path d="M${round(from)} 384V412M${round(to)} 384V412" stroke="#7a4a16" stroke-width="2.5"/>` +
      `<text x="${round((from + to) / 2)}" y="${i % 2 === 0 ? 432 : 378}" font-size="20" text-anchor="middle" data-part="month${i}">${name}</text>`,
  );
  const outside = SCALE.filter(({ month }) => !month).map(({ day }) =>
    disc(5, day === CALIBRATION ? "#1c8f86" : RED, "", [round(scaleOf(day)), 398]),
  );
  // Clear shapes over the scale that say what each month and day is.
  const tips = SCALE.map(({ from, to }, i) => {
    const words = YEAR[i] === undefined ? "" : describe(YEAR[i]);
    return `<rect x="${round(from)}" y="352" width="${round(to - from)}" height="92" data-tip="${words}" fill="transparent"/>`;
  });
  return (
    '<rect x="-470" y="312" width="940" height="164" rx="82" fill="url(#wl-band)"/>' +
    `<rect x="-460" y="322" width="920" height="144" rx="72" fill="${PETROL}"/><rect x="-452" y="330" width="904" height="128" rx="64" fill="url(#wl-scale)"/>` +
    `<path d="${days}" stroke="#7a4a16" stroke-width="1"/><path d="M-434 394H434" stroke="#7a4a16" stroke-width="2"/>${names.join("")}${outside.join("")}` +
    `<g data-part="needle" fill="${RED}"><path d="M-1.5 336H1.5V452H-1.5Z"/><path d="M-9 332H9L0 346ZM-9 456H9L0 442Z"/></g>${tips.join("")}`
  );
};

const badge = (): string =>
  '<g transform="translate(0 276)"><rect x="-214" y="-32" width="428" height="62" rx="31" fill="url(#wl-band)"/>' +
  `<rect x="-206" y="-25" width="412" height="48" rx="24" fill="#0b3b3a"/><text data-part="date" class="script" y="13" font-size="43" text-anchor="middle" fill="${CREAM}"></text></g>` +
  `<g transform="translate(-418 292)">${disc(16, "url(#wl-band)")}<circle data-part="leap" r="11"/></g><text x="-394" y="299" font-size="19" fill="#d8f3ec">Calibration year</text>` +
  `<text x="434" y="299" font-size="24" text-anchor="end" fill="${CREAM}" data-part="year"></text>`;

const draw = (svg: SVGSVGElement): MoveFace => {
  svg.setAttribute("viewBox", "-500 -500 1000 1000");
  svg.innerHTML = [
    definitions(),
    body(),
    `<g transform="translate(0 -96)">${rings()}${hours()}${porthole()}${flight()}${front()}</g>`,
    scale(),
    badge(),
  ].join("");

  const part = parts(svg);
  const show = (name: string, visible: boolean): void =>
    setAttribute(part(name), "display", visible ? "inline" : "none");
  const fill = (name: string, colour: string): void => setAttribute(part(name), "fill", colour);
  const turners = {
    weekdays: new Turner(part("weekdays")),
    weeks: new Turner(part("weeks")),
    mainHand: new Turner(part("main-hand")),
    rocket: new Turner(part("rocket")),
    heading: new Turner(part("heading")),
    sky: new Turner(part("sky")),
  };

  /** Everything that changes no more than once a minute. */
  const dress = (state: ClockState): void => {
    const { fields, night, index, cycle, moon, leap } = state;
    const step = night ? 60 : 30;
    setAttribute(part("now"), "d", sector(268, 202, index * step, (index + 1) * step));
    fill("now", night ? "#3d5fae" : "#ffc94d");
    fill("band", night ? "#142a5c" : IVORY);
    show("hours", !night);
    show("watches", night);
    for (const ticks of ["minor", "major"]) {
      setAttribute(part(ticks), "stroke", night ? "#e9f2f4" : PETROL);
    }
    show("sun", !night);
    show("night-moon", night);
    setAttribute(part("moon"), "d", moonPath(moon.phase, 20));

    const { top, low } = skyOf(cycle);
    setAttribute(part("sky-top"), "stop-color", top);
    setAttribute(part("sky-low"), "stop-color", low);
    fill("hills", mix(low, "#0c4b49", 0.45));
    fill("city", mix(top, "#0b2b3a", 0.62));
    setAttribute(part("masts"), "stroke", mix(top, "#0b2b3a", 0.62));
    const dark = night ? Math.min(1, Math.sin((cycle - 0.5) * 2 * Math.PI) * 4) : 0;
    setAttribute(part("stars"), "opacity", String(round(dark)));
    setAttribute(part("windows"), "opacity", night ? "1" : "0.12");

    [...minuteNumbers(night), 0].forEach((minutes, i) => {
      part(`minutes${i}`).textContent = String(minutes);
    });
    part("sign").textContent = fields.rising ? "← rising" : "falling →";
    fill("sign", fields.rising ? CREAM : "#ffb39f");
    part("own").textContent = fields.intercalary ?? SPARKS;
    part("date").textContent = placesOf(state).date;
    MONTHS.forEach((_, i) => {
      fill(`month${i}`, fields.month === i + 1 ? "#a8241a" : SCALE_INK);
    });
    fill("leap", leap ? "url(#wl-lamp)" : "#0b3b3a");
    part("year").textContent = `Year ${fields.year}`;
  };

  let dressedFor = "";
  let lamp = -1;
  let needle: number | null = null;
  return (state, ease) => {
    const places = placesOf(state);
    const gap = needle === null ? 0 : places.needle - needle;
    const tuning = ease < 1 && Math.abs(gap) > 0.3;
    needle = tuning ? places.needle - gap * (1 - ease) : places.needle;
    setAttribute(part("needle"), "transform", `translate(${round(needle)} 0)`);
    const turning = [
      tuning,
      turners.weekdays.turnTo(places.weekdays, ease),
      turners.weeks.turnTo(places.weeks, ease),
      turners.mainHand.turnTo(places.mainHand, ease),
      turners.rocket.turnTo(places.rocket, ease),
      turners.heading.turnTo(places.heading, ease),
      turners.sky.turnTo(places.sky, ease),
    ];
    setAttribute(part("sky-upright"), "transform", `rotate(${round(-turners.sky.angle)})`);
    if (places.lamp !== lamp) {
      lamp = places.lamp;
      for (const i of divisions(72).keys()) {
        fill(`lamp${i}`, i === lamp ? "#fff1b8" : i < lamp ? "url(#wl-lamp)" : "#5a3a2c");
      }
    }
    const { year, dayOfYear, name, rising, minute } = state.fields;
    const minuteOfHistory = [year, dayOfYear, name, rising, minute].join();
    if (minuteOfHistory !== dressedFor) {
      dressedFor = minuteOfHistory;
      dress(state);
    }
    return turning.includes(true);
  };
};

export const wireless: Face = { id: "wireless", draw };
