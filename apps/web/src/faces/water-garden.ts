// The water garden: Art Nouveau, in brass, enamel and leaded glass. One of the three designs that are kept in
// docs/designs/clock-faces. The metalwork is drawn once; after that, parts only turn, change colour or change words.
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
  metal,
  mix,
  type Point,
  parts,
  range,
  ring,
  round,
  sector,
  setAttribute,
  spokes,
  stops,
  Turner,
  whiplash,
} from "./kit.ts";
import { minuteNumbers, WEEK_PLACES, WEEKDAY_PLACES } from "./shared-places.ts";
import { CALIBRATION_JEWEL, JEWELS, MONTH_SEASONS, MONTH_STARTS, placesOf } from "./water-garden-places.ts";

const INK = "#33230b";
const LINE = "#4a3210";
const LIT = "#ff5a3c";
const FLEURON = "❦";
const CALIBRATION_DAY = "Calibration Day";
/** Enamels for the seasons, in the library's order: Stone, Air, Water, Fire, Wood and Metal. */
const ENAMELS = ["#4f5b6b", "#4d7f92", "#1f6f7a", "#a63f26", "#56662a", "#7a5a29"] as const;
const enamel = (season: number): string => ENAMELS[season] ?? ENAMELS[0];

/** The colours of the glass through the cycle, from dawn to dawn. */
const SKY: readonly { at: number; top: string; middle: string; horizon: string; water: string }[] = [
  { at: 0, top: "#7f97bd", middle: "#eeb59c", horizon: "#f8d58f", water: "#a9a08f" },
  { at: 0.05, top: "#5b9fc9", middle: "#a5d2dc", horizon: "#f4e2b0", water: "#6fa7a0" },
  { at: 0.25, top: "#3e8fc6", middle: "#86c6dc", horizon: "#d6ecd4", water: "#4f9d97" },
  { at: 0.44, top: "#5b93bd", middle: "#b4cfcb", horizon: "#f5d9a0", water: "#6b9a90" },
  { at: 0.5, top: "#5d4b88", middle: "#d4766c", horizon: "#f3a558", water: "#8a6470" },
  { at: 0.55, top: "#20265c", middle: "#41336f", horizon: "#8a4d78", water: "#2f2f5a" },
  { at: 0.75, top: "#0d1540", middle: "#18286a", horizon: "#2b4482", water: "#122450" },
  { at: 0.95, top: "#27376f", middle: "#5b5a92", horizon: "#b98598", water: "#3f4a72" },
  { at: 1, top: "#7f97bd", middle: "#eeb59c", horizon: "#f8d58f", water: "#a9a08f" },
];
const HORIZON = 112;

/** The colour of the glass at a time of the cycle and a height on the dial, before each pane's own tint. */
export const skyColour = (cycle: number, y: number): string => {
  const next = Math.max(
    1,
    SKY.findIndex((row) => cycle <= row.at),
  );
  const [from, to] = SKY.slice(next - 1, next + 1);
  if (from === undefined || to === undefined) {
    throw new RangeError("The cycle runs from 0 to 1.");
  }
  const t = (cycle - from.at) / (to.at - from.at);
  const colour = (part: "top" | "middle" | "horizon" | "water"): string => mix(from[part], to[part], t);
  if (y > HORIZON) {
    return colour("water");
  }
  return y > 0
    ? mix(colour("middle"), colour("horizon"), y / HORIZON)
    : mix(colour("middle"), colour("top"), Math.min(1, -y / 190));
};

interface Pane {
  readonly outline: string;
  readonly y: number;
  /** Towards white above 0, and towards shadow below. */
  readonly tint: number;
}
/** The panes of the sky, in four rings that swirl as they go out. */
const PANES: readonly Pane[] = [
  [203, 166, 24],
  [166, 122, 24],
  [122, 74, 12],
  [74, 26, 12],
].flatMap(([outer = 0, inner = 0, count = 1], row) => {
  const swirl = (r: number): number => 30 * Math.sin((r / 203) * Math.PI * 0.8);
  const side = (angle: number, from: number, to: number): string[] =>
    range(6, (i) => from + ((to - from) * i) / 5).map((r) => at(r, angle + swirl(r)).join(" "));
  const edge = (r: number, from: number, to: number): string[] =>
    range(5, (i) => at(r, from + ((to - from) * i) / 4 + swirl(r)).join(" "));
  return range(count, (i) => {
    const [from, to] = [(i * 360) / count, ((i + 1) * 360) / count];
    const middle = (outer + inner) / 2;
    const outline = [
      ...side(from, inner, outer),
      ...edge(outer, from, to),
      ...side(to, outer, inner),
      ...edge(inner, to, from),
    ];
    return {
      outline: `M${outline.join("L")}Z`,
      y: at(middle, (from + to) / 2 + swirl(middle))[1],
      tint: (((i * 7 + row * 5) % 9) / 9 - 0.5) * 0.34,
    };
  });
});

const text = (x: number, y: number, size: number, part: string): string =>
  `<text class="cream" x="${x}" y="${round(y + size * 0.35)}" font-size="${size}" text-anchor="middle" data-part="${part}"></text>`;

const lily = (x: number, y: number, scale: number, petal: string): string => {
  const petals = [-62, 62, -36, 36, 0].map(
    (angle, i) =>
      `<path transform="rotate(${angle})" d="M0 0C-17 -16 -13 -40 0 -54C13 -40 17 -16 0 0Z" fill="${mix(petal, "#ffffff", i * 0.09)}" stroke="#4a3514" stroke-width="2"/>`,
  );
  return `<g transform="translate(${x} ${y}) scale(${scale})">${petals.join("")}<path d="M-9 -3Q0 -22 9 -3Z" fill="#e2a63a"/></g>`;
};

const corner = (turn: string): string => {
  const stems = [
    whiplash(
      [
        [-478, -60],
        [-505, -170],
        [-478, -300],
        [-405, -372],
        [-362, -412],
        [-368, -462],
        [-414, -462],
        [-448, -462],
        [-456, -424],
        [-430, -414],
      ],
      17,
    ),
    whiplash(
      [
        [-487, -130],
        [-470, -240],
        [-440, -270],
        [-392, -300],
      ],
      9,
    ),
    whiplash(
      [
        [-470, -290],
        [-498, -340],
        [-498, -420],
        [-476, -470],
      ],
      9,
    ),
  ].join("");
  const half = (mirror: string, shadow: string): string =>
    `<g transform="${mirror}"><path d="${stems}" fill="#2b1c08" opacity=".45" transform="translate(${shadow})"/>` +
    `<path d="${stems}" fill="url(#wg-brass)"/>` +
    `<path d="M-474 -288C-450 -262 -432 -262 -418 -284C-436 -300 -456 -302 -474 -288Z" fill="#2f7d6c" stroke="#3a2c14" stroke-width="2"/></g>`;
  return (
    `<g transform="${turn}">${half("rotate(0)", "3 5")}${half("matrix(0 1 1 0 0 0)", "5 3")}` +
    `<g transform="translate(-392 -392) rotate(-45)">${lily(0, 22, 0.95, "#e9b7ae")}</g></g>`
  );
};

const definitions = (): string => `<defs>
  ${metal("wg-brass", { dark: "#7a5418", mid: "#c1913c", light: "#f0d488", shine: "#fff3cf", turns: 2, offset: 0.06 })}
  ${metal("wg-bronze", { dark: "#33240f", mid: "#5c4320", light: "#8a6832", shine: "#92703a", turns: 3, offset: 0.2 })}
  <radialGradient id="wg-pearl" cx=".35" cy=".3">${stops([
    [0, "#fffdf2"],
    [0.5, "#e8dcc0"],
    [1, "#9a855a"],
  ])}</radialGradient>
  <radialGradient id="wg-sun">${stops([
    [0, "#fff6cf"],
    [0.6, "#ffd257"],
    [1, "#e0862a"],
  ])}</radialGradient>
  <radialGradient id="wg-moon" cx=".4" cy=".35">${stops([
    [0, "#ffffff"],
    [0.7, "#dfe6ee"],
    [1, "#9fb0c4"],
  ])}</radialGradient>
  <linearGradient id="wg-hand">${stops([
    [0, "#fbe8ae"],
    [0.5, "#a8762a"],
    [1, "#5f3f12"],
  ])}</linearGradient>
  <linearGradient id="wg-shine" x1=".1" y1="0" x2=".6" y2="1">${stops([
    [0, "#ffffff", 0.3],
    [0.5, "#ffffff", 0.02],
    [1, "#ffffff", 0],
  ])}</linearGradient>
  <clipPath id="wg-glass"><circle r="203"/></clipPath>
</defs>`;

/** The bezel is the year, from the turn of the year at the foot to midsummer at the crown. */
const bezel = (): string => {
  const plate = (from: number, to: number, season: number): string =>
    `<path d="${sector(476, 446, from, to)}" fill="${enamel(season)}" stroke="${LINE}" stroke-width="1.5"/>`;
  const days = MONTH_STARTS.flatMap((start) => range(27, (day) => start + day + 0.5));
  // Longer marks where each row of the month begins. Months do not start on the first day of the week.
  const weeks = MONTH_STARTS.flatMap((start, month) =>
    (month < 6 ? [0, 6, 15, 24] : [0, 3, 12, 21]).map((day) => start + day),
  );
  const jewel = (angle: number, part: string): string =>
    disc(8, "url(#wg-pearl)", `data-part="${part}" stroke="${LINE}" stroke-width="2"`, at(461, angle));
  return [
    ...MONTH_STARTS.map((start, month) => plate(start + 0.6, start + 26.4, MONTH_SEASONS[month] ?? 0)),
    plate(168.6, 191.4, 0),
    plate(354.6, 365.4, 3),
    ...MONTHS.map(({ name }, month) => {
      const middle = (MONTH_STARTS[month] ?? 0) + 13.5;
      return arcText(name, 461, middle, 23, { flip: isBelow(middle), span: 13, className: "cream" });
    }),
    `<path d="${spokes(442, 432, days)}" stroke="${LINE}" stroke-width="1.6"/>`,
    `<path d="${spokes(444, 430, weeks)}" stroke="${LINE}" stroke-width="3"/>`,
    ...JEWELS.map((angle, i) => jewel(angle, `jewel${i}`)),
    disc(6, "none", `data-part="calibration" stroke="${LINE}" stroke-width="2"`, at(485, CALIBRATION_JEWEL)),
  ].join("");
};

/** Clear shapes over the bezel, larger than what they cover, that say what each month and jewel is. */
const tips = (): string => {
  const area = (outline: string, words: string, more = ""): string =>
    `<path d="${outline}" data-tip="${words}" fill="transparent" ${more}/>`;
  const months = YEAR.filter(({ meaning }) => meaning !== null).map((month, i) => {
    const start = MONTH_STARTS[i] ?? 0;
    return area(sector(478, 430, start, start + 27), describe(month));
  });
  const outside = YEAR.filter(({ meaning }) => meaning === null);
  const everyYear = outside.filter(({ name }) => name !== CALIBRATION_DAY);
  const days = everyYear.map((day, i) => {
    const angle = JEWELS[i] ?? 0;
    return area(sector(478, 430, angle - 2, angle + 2), describe(day));
  });
  const calibration = sector(500, 474, CALIBRATION_JEWEL - 2.5, CALIBRATION_JEWEL + 2.5);
  return [...months, ...days, area(calibration, CALIBRATION_DAY, 'data-part="calibration-tip"')].join("");
};

/** The two rings, engraved for reading at the crown or, turned over, at the foot. */
const engraving = (flip: boolean): string => {
  const side = flip ? "below" : "above";
  const weeks = ["First week", "Second week", "Third week", "Fourth week"].map((name, i) =>
    arcText(name, 407, (i * 360) / WEEK_PLACES, 24, { flip, span: 34, className: "ink" }),
  );
  // The fifth place carries the name of a day that is in no month.
  const own = arcText(FLEURON, 407, 288, 24, { flip, span: 34, className: "ink", part: `own-${side}` });
  const days = [...WEEKDAYS, FLEURON].map((name, i) =>
    arcText(name, 367, (i * 360) / WEEKDAY_PLACES, 25, { flip, span: 17, className: "cream" }),
  );
  return `<g data-part="weeks-${side}">${weeks.join("")}${own}</g><g data-part="weekdays-${side}">${days.join("")}</g>`;
};

const moonRing = (): string => {
  const stars = range(60, (i) => `M${at(318 + ((i * 11) % 22), i * 6 + 2).join(" ")}h.01`).join("");
  return (
    ring(346, 311, "#14264f", 'stroke="#2a1c08" stroke-width="3"') +
    `<path d="${stars}" stroke="#f1d98a" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>` +
    `<g data-part="moon-arm"><g transform="translate(0 -328.5)"><g data-part="moon-upright">` +
    `${disc(15.5, "#3a4772", 'stroke="#e9cf86" stroke-width="2"')}<path data-part="moon" fill="url(#wg-moon)"/></g></g></g>`
  );
};

const names = (): string => {
  const hour = (i: number): number => 195 + i * 30;
  const watch = (i: number): number => 210 + i * 60;
  return (
    ring(310, 263, "#f6edd6", 'data-part="band" stroke="#3d2a0c" stroke-width="3"') +
    `<g data-part="hours">${HOURS.map(({ name }, i) =>
      arcText(name, 286.5, hour(i), 24, { flip: isBelow(hour(i)), span: 15, part: `hour${i}` }),
    ).join("")}<path d="${spokes(310, 263, divisions(12))}" stroke="#3d2a0c" stroke-width="2.5"/></g>` +
    `<g data-part="watches">${WATCHES.map(({ name }, i) =>
      arcText(name, 286.5, watch(i), 28, { flip: isBelow(watch(i)), span: 29, part: `watch${i}` }),
    ).join("")}<path d="${spokes(310, 263, divisions(6))}" stroke="#d9b65e" stroke-width="2.5"/></g>` +
    // 12 major and 96 minor divisions.
    ring(263, 245, "url(#wg-brass)", 'stroke="#3d2a0c" stroke-width="2"') +
    `<path d="${spokes(260, 250, divisions(96))}" stroke="${INK}" stroke-width="2"/>` +
    `<path d="${spokes(263, 245, divisions(12))}" stroke="${INK}" stroke-width="5"/>`
  );
};

/** Minutes rise on the left, where the buds are, and fall on the right with the leaves. */
const minuteRing = (): string => {
  const bud = (angle: number): string =>
    `<g transform="translate(${at(222, angle).join(" ")}) rotate(${angle + 90})"><path d="M0 9V-2M0 5Q-8 4 -9 -4Q-1 -4 0 5Q8 4 9 -4Q1 -4 0 5M0 -2Q-5 -7 0 -13Q5 -7 0 -2Z" fill="#a9d68f" stroke="#dcefc6" stroke-width="1.3"/></g>`;
  const leaf = (angle: number): string =>
    `<g transform="translate(${at(222, angle).join(" ")}) rotate(${angle + 60})"><path d="M0 11Q-10 2 0 -12Q10 2 0 11ZM0 13V-8" fill="#eba14e" stroke="#ffe0ad" stroke-width="1.3"/></g>`;
  return (
    `<path data-part="rising" d="${sector(244, 205, 180, 360)}" stroke="#2a1c08" stroke-width="2"/>` +
    `<path data-part="falling" d="${sector(244, 205, 0, 180)}" stroke="#2a1c08" stroke-width="2"/>` +
    `<path d="${spokes(244, 238, divisions(72))}" stroke="#fdf3d8" stroke-width="1.6"/>` +
    `<path d="${spokes(244, 234, divisions(8))}" stroke="#fdf3d8" stroke-width="3"/>` +
    range(8, (i) => text(...at(220, 180 + i * 45), 23, `minutes${i}`)).join("") +
    range(4, (i) => bud(202.5 + i * 45) + leaf(22.5 + i * 45)).join("")
  );
};

const glass = (): string => {
  const stars = range(34, (i): Point => at(40 + ((i * 53) % 150), (i * 137.5) % 360))
    .filter(([, y]) => y < 70)
    .map(
      ([x, y], i) =>
        `<path transform="translate(${x} ${y}) scale(${0.6 + (i % 3) * 0.3})" d="M0 -7L1.6 -1.6L7 0L1.6 1.6L0 7L-1.6 1.6L-7 0L-1.6 -1.6Z"/>`,
    );
  const pad = (x: number, y: number, width: number): string =>
    `<ellipse cx="${x}" cy="${y}" rx="${width}" ry="13" fill="#2f7d5c" stroke="${INK}" stroke-width="3"/>`;
  return (
    `<g clip-path="url(#wg-glass)">${PANES.map(({ outline }, i) => `<path data-part="pane${i}" d="${outline}" stroke="#3a2a10" stroke-width="3.2"/>`).join("")}` +
    `<g data-part="stars" fill="#ffe9a8">${stars.join("")}</g>` +
    `<path d="M-210 118Q-150 106 -96 116T20 114T130 116T210 112" fill="none" stroke="#3a2a10" stroke-width="4"/>` +
    `${pad(-92, 150, 60)}${pad(84, 158, 66)}${pad(0, 184, 84)}` +
    `${lily(-92, 150, 0.8, "#f3d3cd")}${lily(84, 158, 0.86, "#f6ead2")}${lily(0, 186, 1.05, "#e6a7a4")}</g>` +
    `<circle r="204" fill="none" stroke="url(#wg-brass)" stroke-width="7"/><circle r="203" fill="url(#wg-shine)"/>` +
    disc(28, "url(#wg-brass)", `stroke="${INK}" stroke-width="2"`)
  );
};

/** The lily that points at the date, and the window over the two rings that it carries round the year. */
const carriage = (): string => {
  const frame = whiplash(
    [
      [100, -330],
      [122, -352],
      [126, -392],
      [122, -416],
      [112, -440],
      [60, -424],
      [6, -436],
    ],
    13,
    0.3,
    0.5,
  );
  const curl = whiplash(
    [
      [118, -372],
      [140, -380],
      [154, -400],
      [146, -418],
      [138, -430],
      [124, -422],
      [130, -410],
    ],
    8,
  );
  return (
    `<g data-part="carriage"><path d="${sector(431, 346, -17.5, 17.5)}" fill="#fff4cf" opacity=".2"/>` +
    `<g fill="url(#wg-hand)" stroke="${INK}" stroke-width="1.5">` +
    `<path d="${frame}"/><path d="${curl}"/><g transform="scale(-1 1)"><path d="${frame}"/><path d="${curl}"/></g>` +
    `<path d="M0 -414C-13 -424 -10 -436 0 -452C10 -436 13 -424 0 -414Z"/></g>` +
    `${disc(5, "#d6463a", `stroke="${INK}"`, [0, -426])}</g>`
  );
};

const hands = (): string => {
  const main =
    "M-5 40C-9 20 -7 -30 -4 -84L4 -84C7 -30 9 20 5 40Q0 52 -5 40ZM-5 -176C-13 -198 -3 -216 0 -258C3 -216 13 -198 5 -176Z";
  const minute = "M-3 46C-8 20 -4 -60 -9 -120C-12 -160 -3 -190 0 -240C3 -190 12 -160 9 -120C4 -60 8 20 3 46Z";
  const flames = range(16, (i) => {
    const [curl, length, back] = i % 2 === 0 ? [-1, 54, 8] : [7, 47, -2];
    return `<path transform="rotate(${i * 22.5})" d="M-6 -28Q${curl} -40 0 -${length}Q${back} -38 6 -28Z" fill="#f2b03c" stroke="#7a4c12" stroke-width="1.3"/>`;
  }).join("");
  return (
    `<g opacity=".3" transform="translate(5 8)"><path data-part="main-shadow" d="${main}"/><path data-part="minute-shadow" d="${minute}"/></g>` +
    `<g data-part="main-hand"><path d="${main}" fill="url(#wg-hand)" stroke="${INK}" stroke-width="1.5"/><g transform="translate(0 -130)">` +
    `<g data-part="sun">${flames}${disc(29, "url(#wg-sun)", 'stroke="#7a4c12" stroke-width="2"')}</g>` +
    `<g data-part="night-moon">${disc(46, "#1a2858", 'stroke="url(#wg-hand)" stroke-width="5"')}<path d="M10 -36A37 37 0 1 0 10 36A29 29 0 1 1 10 -36Z" fill="url(#wg-moon)"/><path transform="translate(17 0)" d="M0 -13L3 -3L13 0L3 3L0 13L-3 3L-13 0L-3 -3Z" fill="#ffe9a8"/></g></g></g>` +
    `<g data-part="minute-hand"><path d="${minute}" fill="#fbf1d6" stroke="${INK}" stroke-width="2"/><path d="M0 -40V-205" stroke="#a8762a" stroke-width="1.5"/></g>` +
    `<g data-part="pulse-hand"><path d="M0 60L-1.6 0L0 -236L1.6 0Z" fill="#c8362c" stroke="#5a120c" stroke-width=".8"/><path transform="translate(0 60)" d="M0 -14L4 -4L14 0L4 4L0 14L-4 4L-14 0L-4 -4Z" fill="#c8362c" stroke="#5a120c"/></g>` +
    disc(13, "url(#wg-pearl)", `stroke="${INK}" stroke-width="2"`)
  );
};

const draw = (svg: SVGSVGElement): MoveFace => {
  svg.setAttribute("viewBox", "-500 -500 1000 1000");
  svg.innerHTML = [
    definitions(),
    ...["scale(1 1)", "scale(-1 1)", "scale(1 -1)", "scale(-1 -1)"].map(corner),
    disc(494, "#1d1306", 'opacity=".5"', [5, 9]),
    ring(490, 200, "url(#wg-brass)"),
    ring(490, 484, "none", 'stroke="#5b3d10" stroke-width="2"'),
    bezel(),
    ring(430, 389, "url(#wg-brass)", 'stroke="#3d2a0c" stroke-width="3"'),
    ring(389, 347, "url(#wg-bronze)", 'stroke="#2a1c08" stroke-width="3"'),
    engraving(false),
    engraving(true),
    moonRing(),
    names(),
    minuteRing(),
    glass(),
    carriage(),
    hands(),
    tips(),
  ].join("");

  const part = parts(svg);
  const show = (name: string, visible: boolean): void =>
    setAttribute(part(name), "display", visible ? "inline" : "none");
  const fill = (name: string, colour: string): void => setAttribute(part(name), "fill", colour);
  const turners = {
    carriage: new Turner(part("carriage")),
    weekdays: new Turner(part("weekdays-above"), part("weekdays-below")),
    weeks: new Turner(part("weeks-above"), part("weeks-below")),
    moon: new Turner(part("moon-arm")),
    mainHand: new Turner(part("main-hand"), part("main-shadow")),
    minuteHand: new Turner(part("minute-hand"), part("minute-shadow")),
    pulseHand: new Turner(part("pulse-hand")),
  };

  /** Everything that changes no more than once a minute. */
  const dress = (state: ClockState): void => {
    const { fields, night, index, cycle, moon } = state;
    const places = placesOf(state);
    const below = isBelow(places.carriage);
    for (const name of ["weeks", "weekdays"]) {
      show(`${name}-above`, !below);
      show(`${name}-below`, below);
    }
    for (const side of ["above", "below"]) {
      part(`own-${side}`).textContent = fields.intercalary ?? FLEURON;
    }
    JEWELS.forEach((_, i) => {
      fill(`jewel${i}`, i === places.jewel ? LIT : "url(#wg-pearl)");
    });
    show("calibration", places.calibration !== "absent");
    show("calibration-tip", places.calibration !== "absent");
    fill("calibration", places.calibration === "lit" ? LIT : "#f7e2a0");
    setAttribute(part("moon"), "d", moonPath(moon.phase, 14));

    show("hours", !night);
    show("watches", night);
    show("sun", !night);
    show("night-moon", night);
    fill("band", night ? "#16234f" : "#f6edd6");
    HOURS.forEach((_, i) => {
      fill(`hour${i}`, i === index ? "#b3261a" : INK);
    });
    WATCHES.forEach((_, i) => {
      fill(`watch${i}`, i === index ? "#ffd257" : "#cfd6ea");
    });
    minuteNumbers(night).forEach((minutes, i) => {
      part(`minutes${i}`).textContent = String(minutes);
    });
    fill("rising", fields.rising ? "#327349" : "#22402f");
    fill("falling", fields.rising ? "#4d2817" : "#a8461f");

    PANES.forEach(({ y, tint }, i) => {
      fill(`pane${i}`, mix(skyColour(cycle, y), tint > 0 ? "#ffffff" : "#1b2a4a", Math.abs(tint)));
    });
    const dark = night ? Math.min(1, Math.sin((cycle - 0.5) * 2 * Math.PI) * 4) : 0;
    setAttribute(part("stars"), "opacity", String(round(dark)));
  };

  let dressedFor = "";
  return (state, ease) => {
    const places = placesOf(state);
    const turning = [
      turners.carriage.turnTo(places.carriage, ease),
      turners.weekdays.turnTo(places.weekdays, ease),
      turners.weeks.turnTo(places.weeks, ease),
      turners.moon.turnTo(places.moon, ease),
      turners.mainHand.turnTo(places.mainHand, ease),
      turners.minuteHand.turnTo(places.minuteHand, ease),
      turners.pulseHand.turnTo(places.pulseHand, ease),
    ];
    setAttribute(part("moon-upright"), "transform", `rotate(${round(-turners.moon.angle)})`);
    const { year, dayOfYear, name, rising, minute } = state.fields;
    const minuteOfHistory = [year, dayOfYear, name, rising, minute].join();
    if (minuteOfHistory !== dressedFor) {
      dressedFor = minuteOfHistory;
      dress(state);
    }
    return turning.includes(true);
  };
};

export const waterGarden: Face = { id: "water-garden", draw };
