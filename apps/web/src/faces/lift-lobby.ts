// The lift lobby: Art Deco, in black lacquer, brass and jade. One of the designs that are kept in
// docs/designs/clock-faces. Three rings turn behind one fixed index, and at dusk the dial changes from ivory to lacquer.
import { HOURS, WATCHES } from "@arkane-systems/empire-time";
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
  parts,
  range,
  ring,
  type Stop,
  sector,
  setAttribute,
  spokes,
  stops,
  Turner,
} from "./kit.ts";
import { NARROW, NO_MONTH, NO_WEEKDAY, placesOf, WEEK_NAMES, WEEKDAY_NAMES, YEAR_PLACES } from "./lift-lobby-places.ts";
import { minuteNumbers, WEEK_PLACES, WEEKDAY_PLACES } from "./shared-places.ts";

const BLACK = "#17181b";
const LACQUER = "#121417";
const JADE = "#0f5a50";
const IVORY = "#f1e7cd";
const CREAM = "#f7ecc8";
const BRASS = "#d9b35c";
const RED = "#b9261b";
const CALIBRATION_DAY = "Calibration Day";

const gradient = (
  id: string,
  list: readonly Stop[],
  [x1, y1, x2, y2]: readonly [number, number, number, number],
): string => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;

const definitions = (): string => `<defs>
  ${metal("ll-brass", { dark: "#6b4a14", mid: "#b98a35", light: "#f9e6a6", shine: "#ffffff", turns: 2, offset: 0.1 })}
  ${metal("ll-steel", { dark: "#5a6066", mid: "#a9b0b5", light: "#f2f5f6", shine: "#ffffff", turns: 2, offset: 0.1 })}
  ${gradient(
    "ll-rim",
    [
      [0, "#f9e6a6"],
      [0.45, "#b98a35"],
      [0.55, "#6b4a14"],
      [1, BRASS],
    ],
    [0, 0, 1, 1],
  )}
  ${gradient(
    "ll-hand-day",
    [
      [0, "#3a3d42"],
      [0.5, "#0b0c0e"],
      [0.5, "#2a2d31"],
      [1, "#0b0c0e"],
    ],
    [0, 0, 1, 0],
  )}
  ${gradient(
    "ll-hand-night",
    [
      [0, "#ffffff"],
      [0.5, "#aeb6bb"],
      [0.5, "#dfe4e7"],
      [1, "#7d868c"],
    ],
    [0, 0, 1, 0],
  )}
  ${gradient(
    "ll-glass",
    [
      [0, "#ffffff", 0.22],
      [0.42, "#ffffff", 0.05],
      [0.43, "#ffffff", 0],
    ],
    [0.1, 0, 0.7, 1],
  )}
  ${gradient(
    "ll-bar",
    [
      [0, "#6b4a14"],
      [0.18, "#f9e6a6"],
      [0.5, "#c99b45"],
      [0.82, "#f4dc96"],
      [1, "#6b4a14"],
    ],
    [0, 0, 1, 0],
  )}
  <radialGradient id="ll-moon">${stops([
    [0, "#ffffff"],
    [1, "#c5ccd1"],
  ])}</radialGradient>
</defs>`;

/** The case: a black square with a double border, and rays from each corner. */
const box = (): string => {
  const rays = range(9, (i) => {
    const angle = 90 + (i + 0.5) * 10;
    return `M0 0L${at(330, angle).join(" ")}`;
  }).join("");
  const corners = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ].map(
    ([x, y]) =>
      `<path transform="scale(${x} ${y}) translate(-494 -494)" d="${rays}" stroke="url(#ll-brass)" stroke-width="4"/>`,
  );
  return (
    '<rect x="-498" y="-498" width="996" height="996" fill="#0f1113"/>' +
    '<rect x="-492" y="-492" width="984" height="984" fill="none" stroke="url(#ll-brass)" stroke-width="7"/>' +
    '<rect x="-480" y="-480" width="960" height="960" fill="none" stroke="url(#ll-brass)" stroke-width="2"/>' +
    corners.join("")
  );
};

/** How the longer names are divided to fit on the two lines of a narrow plate. */
const PLATES: Readonly<Record<string, readonly [string, string]>> = {
  "Yearsdawn Day": ["Years-", "dawn"],
  "Midyear's Day": ["Mid-", "year"],
  [CALIBRATION_DAY]: ["Calib-", "ration"],
  "Yearsend Day": ["Years-", "end"],
};

const monthRing = (): string => {
  const places = YEAR_PLACES.map(({ name, width, angle }, i) => {
    const words = YEAR[i] === undefined ? name : describe(YEAR[i]);
    const edges = [angle - width / 2, angle + width / 2] as const;
    const line = `<path d="${spokes(472, 434, [edges[0]])}" stroke="url(#ll-rim)" stroke-width="3"/>`;
    const tip = `<path d="${sector(474, 432, ...edges)}" data-tip="${words}" fill="transparent"/>`;
    if (width !== NARROW) {
      return `${line}<g fill="${CREAM}">${arcText(name, 453, angle, 27, { span: 13 })}</g>${tip}`;
    }
    const [plate, ink] = name === CALIBRATION_DAY ? [RED, "#ffffff"] : [IVORY, BLACK];
    const [upper = "", lower = ""] = PLATES[name] ?? name.split(" ");
    return (
      `<path d="${sector(472, 434, ...edges)}" fill="${plate}"/>${line}` +
      `<g fill="${ink}">${arcText(upper, 461, angle, 14.5, { span: 6 })}${arcText(lower, 445, angle, 14.5, { span: 6 })}</g>${tip}`
    );
  });
  return `<g data-part="months">${places.join("")}</g>`;
};

const weekRings = (): string => {
  const weeks = WEEK_NAMES.map(
    (name, i) =>
      `<g fill="${name === NO_MONTH ? "#ff8d6e" : CREAM}">${arcText(name, 410, (i * 360) / WEEK_PLACES, 26, { span: 36 })}</g>`,
  );
  const bars = range(WEEK_PLACES, (i) => sector(425, 395, i * 72 + 35.4, i * 72 + 36.6)).join("");
  const weekdays = WEEKDAY_NAMES.map((name, i) => {
    const size = name === NO_WEEKDAY ? 24 : 27;
    // The day of rest and the day that is no weekday are in red.
    return `<g fill="${i >= WEEKDAY_PLACES - 2 ? RED : BLACK}">${arcText(name, 366, (i * 360) / WEEKDAY_PLACES, size, { span: 18 })}</g>`;
  });
  const between = divisions(WEEKDAY_PLACES).map((angle) => angle + 18);
  return (
    `<g data-part="weeks">${weeks.join("")}<path d="${bars}" fill="${BRASS}"/></g>` +
    `<g data-part="weekdays">${weekdays.join("")}<path d="${spokes(386, 346, between)}" stroke="#b98a35" stroke-width="3"/></g>`
  );
};

interface DialColours {
  readonly ground: string;
  readonly rays: readonly [string, string];
  readonly ink: string;
  readonly falling: string;
  readonly metal: string;
}
const DAY: DialColours = {
  ground: "#f6efdc",
  rays: ["#e2c98f", "#f1e4c3"],
  ink: BLACK,
  falling: RED,
  metal: "url(#ll-brass)",
};
const NIGHT: DialColours = {
  ground: "#101216",
  rays: ["#2b3440", "#191d24"],
  ink: "#e6ebee",
  falling: "#ff7a5e",
  metal: "url(#ll-steel)",
};

/** The whole dial, for the day or the night. Only one of them shows. */
const dial = (night: boolean): string => {
  const { ground, rays, ink, falling, metal: trim } = night ? NIGHT : DAY;
  const [names, kind] = night ? [WATCHES, "watch"] : [HOURS, "hour"];
  const step = 360 / names.length;
  const cells = names.map(({ name }, i) => {
    const middle = (i + 0.5) * step;
    return (
      `<path data-part="${kind}-cell${i}" d="${sector(314, 262, i * step + 1, (i + 1) * step - 1)}" stroke="${trim}" stroke-width="2.5"/>` +
      arcText(name, 288, middle, night ? 30 : 23, { flip: isBelow(middle), span: step / 2, part: `${kind}${i}` })
    );
  });
  const wedges = (offset: number): string =>
    range(36, (i) => sector(206, 40, i * 10 + offset, i * 10 + offset + 5)).join("");
  const blades = range(12, (i) => sector(i % 3 === 0 ? 204 : 178, 40, i * 30 - 1.6, i * 30 + 1.6)).join("");
  const studs = range(12, (i) => `<path transform="rotate(${i * 30})" d="M-6 -336H6L0 -314Z"/>`).join("");
  const minutes = minuteNumbers(night).map((minute, i) =>
    label(String(minute), at(229, i * 45), 27, { fill: i >= 4 ? falling : ink }),
  );
  return (
    `<g data-part="${night ? "night" : "day"}">${disc(338, ground)}` +
    `<path d="${wedges(0)}" fill="${rays[0]}"/><path d="${wedges(5)}" fill="${rays[1]}"/><path d="${blades}" fill="${trim}"/>` +
    cells.join("") +
    // 12 major and 96 minor divisions.
    `<path d="${spokes(334, 322, divisions(96))}" stroke="${ink}" stroke-width="2"/>` +
    `<g fill="${trim}" stroke="${ink}">${studs}</g>` +
    ring(258, 254, trim) +
    ring(212, 206, trim) +
    `<path d="${spokes(254, 247, divisions(72))}" stroke="${ink}" stroke-width="1.8"/>` +
    `<path d="${spokes(254, 243, divisions(8))}" stroke="${ink}" stroke-width="4"/>${minutes.join("")}</g>`
  );
};

/** The four small dials in the corners: the moon, the pulses, the year, and whether minutes are rising or falling. */
const dishes = (): string => {
  const dish = (x: number, y: number, inside: string): string =>
    `<g transform="translate(${x * 406} ${y * 406})">${disc(85, "#0c0d0f")}${disc(82, "url(#ll-rim)")}${disc(73, "#0c0d0f")}${inside}</g>`;
  const pulses = divisions(72).filter((_, i) => i % 6 === 0);
  return [
    dish(
      -1,
      -1,
      `${disc(66, "#16213d")}<path data-part="moon" fill="url(#ll-moon)"/>${disc(66, "none", `stroke="${BRASS}" stroke-width="2"`)}`,
    ),
    dish(
      1,
      -1,
      `<path d="${spokes(70, 60, pulses)}" stroke="${CREAM}" stroke-width="3"/>` +
        range(4, (i) => label(String(i * 18), at(46, i * 90), 24, { fill: CREAM })).join("") +
        `<path data-part="pulse-hand" d="M-3 18L0 -66L3 18Z" fill="#ff6a45"/>${disc(6, BRASS)}`,
    ),
    dish(
      -1,
      1,
      `${label("year", [0, -34], 23, { fill: BRASS })}${label("", [0, 6], 42, { fill: CREAM, part: "year" })}` +
        `<path d="M-30 38H30M-20 46H20M-10 54H10" stroke="${BRASS}" stroke-width="3"/>`,
    ),
    dish(
      1,
      1,
      `<path data-part="sign" transform="translate(0 -10)" stroke-width="9" fill="none" stroke-linecap="square"/>${label("", [0, 38], 25, { part: "sign-word" })}`,
    ),
  ].join("");
};

const hands = (): string =>
  `<g data-part="main-hand"><path data-part="main-blade" stroke="${BRASS}" d="M-13 60L-7 0L-13 -92L-24 -120L-13 -148L-6 -205L-3 -250L0 -318L3 -250L6 -205L13 -148L24 -120L13 -92L7 0L13 60L0 76Z" stroke-width="2.5"/>${disc(12, BRASS, "", [0, -120])}</g>` +
  `<path data-part="minute-hand" d="M-5 64L-3 -150L-10 -168L0 -250L10 -168L3 -150L5 64Z" stroke="${BRASS}" stroke-width="1.5"/>` +
  disc(40, "url(#ll-rim)", 'stroke="#0f1113" stroke-width="2"') +
  `<g data-part="sun">${disc(33, "#f6b93b")}<path d="${spokes(33, 17, divisions(16))}" stroke="#7a3f0c" stroke-width="3"/>${disc(15, "#fff1bf", 'stroke="#7a3f0c" stroke-width="2"')}</g>` +
  `<g data-part="crescent">${disc(33, "#16213d")}<path d="M9 -25A26 26 0 1 0 9 25A20 20 0 1 1 9 -25Z" fill="#eef2f4"/></g>` +
  disc(338, "url(#ll-glass)", 'pointer-events="none"');

/** The fixed index, with a stepped frame and a line for each ring. The pointer passes through it to the ring behind. */
const index = (): string => {
  const line = (i: number, y: number, fill: string): string => label("", [0, y], 28, { fill, part: `line${i}` });
  return (
    '<g pointer-events="none"><path d="M-92 -478H92V-436H84V-392H76V-344H60L44 -330H-44L-60 -344H-76V-392H-84V-436H-92ZM-84 -470V-438H84V-470ZM-76 -427V-394H76V-427ZM-68 -384V-349H68V-384Z" fill-rule="evenodd" fill="url(#ll-bar)" stroke="#17181b" stroke-width="2"/>' +
    `<rect x="-84" y="-470" width="168" height="32" fill="${JADE}"/><rect x="-76" y="-427" width="152" height="33" fill="${LACQUER}"/><rect x="-68" y="-384" width="136" height="35" fill="${IVORY}"/>` +
    `${line(0, -454, "#fff6d6")}${line(1, -410, "#fff6d6")}${line(2, -366, BLACK)}<path d="M-10 -330H10L0 -316Z" fill="${RED}"/></g>`
  );
};

/** The size that fits a line of the index: long names are set smaller. */
const LINE_SIZES: readonly ((text: string) => number)[] = [
  (date) => (date.length > 11 ? 22 : 28),
  () => 24,
  (weekday) => (weekday === NO_WEEKDAY ? 24 : 28),
];
const LINE_MIDDLES = [-454, -410, -366] as const;

const draw = (svg: SVGSVGElement): MoveFace => {
  svg.setAttribute("viewBox", "-500 -500 1000 1000");
  svg.innerHTML = [
    definitions(),
    box(),
    disc(480, "#0f1113"),
    ring(478, 338, "url(#ll-brass)"),
    ring(472, 434, JADE),
    ring(429, 391, LACQUER),
    ring(386, 346, IVORY),
    monthRing(),
    weekRings(),
    dial(false),
    dial(true),
    dishes(),
    hands(),
    index(),
  ].join("");

  const part = parts(svg);
  const show = (name: string, visible: boolean): void =>
    setAttribute(part(name), "display", visible ? "inline" : "none");
  const fill = (name: string, colour: string): void => setAttribute(part(name), "fill", colour);
  const turners = {
    months: new Turner(part("months")),
    weeks: new Turner(part("weeks")),
    weekdays: new Turner(part("weekdays")),
    mainHand: new Turner(part("main-hand")),
    minuteHand: new Turner(part("minute-hand")),
    pulseHand: new Turner(part("pulse-hand")),
  };
  const write = (name: string, text: string, size: number, y: number): void => {
    const node = part(name);
    node.textContent = text;
    setAttribute(node, "font-size", String(size));
    setAttribute(node, "y", String(y + size * 0.35));
  };

  /** Everything that changes no more than once a minute. */
  const dress = (state: ClockState): void => {
    const { fields, night, index: now, moon } = state;
    placesOf(state).lines.forEach((line, i) => {
      write(`line${i}`, line, LINE_SIZES[i]?.(line) ?? 24, LINE_MIDDLES[i] ?? 0);
    });
    setAttribute(part("moon"), "d", moonPath(moon.phase, 58));
    write("year", String(fields.year), String(fields.year).length > 4 ? 32 : 42, 6);
    show("day", !night);
    show("night", night);
    show("sun", !night);
    show("crescent", night);
    HOURS.forEach((_, i) => {
      fill(`hour-cell${i}`, i === now ? BLACK : "none");
      fill(`hour${i}`, i === now ? "#ffe9a8" : BLACK);
    });
    WATCHES.forEach((_, i) => {
      fill(`watch-cell${i}`, i === now ? "#dfe5e8" : "none");
      fill(`watch${i}`, i === now ? "#101216" : "#e6ebee");
    });
    for (const hand of ["main-blade", "minute-hand"]) {
      fill(hand, `url(#ll-hand-${night ? "night" : "day"})`);
    }
    const colour = fields.rising ? CREAM : "#ff7a5e";
    setAttribute(part("sign"), "d", fields.rising ? "M34 0H-30M-10 -20L-31 0L-10 20" : "M-34 0H30M10 -20L31 0L10 20");
    setAttribute(part("sign"), "stroke", colour);
    part("sign-word").textContent = fields.rising ? "rising" : "falling";
    fill("sign-word", colour);
  };

  let dressedFor = "";
  return (state, ease) => {
    const places = placesOf(state);
    const turning = [
      turners.months.turnTo(places.months, ease),
      turners.weeks.turnTo(places.weeks, ease),
      turners.weekdays.turnTo(places.weekdays, ease),
      turners.mainHand.turnTo(places.mainHand, ease),
      turners.minuteHand.turnTo(places.minuteHand, ease),
      turners.pulseHand.turnTo(places.pulseHand, ease),
    ];
    const { year, dayOfYear, name, rising, minute } = state.fields;
    const minuteOfHistory = [year, dayOfYear, name, rising, minute].join();
    if (minuteOfHistory !== dressedFor) {
      dressedFor = minuteOfHistory;
      dress(state);
    }
    return turning.includes(true);
  };
};

export const liftLobby: Face = { id: "lift-lobby", draw };
