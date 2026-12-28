// Drawing helpers for clock faces. Angles are in degrees, clockwise from the top, and the centre of the dial is 0, 0.
// Everything but `metal` and `Turner` is plain text and arithmetic, and runs without a browser.

export type Point = readonly [number, number];

export const round = (x: number): number => Math.round(x * 100) / 100;
export const range = <T>(count: number, make: (i: number) => T): T[] =>
  Array.from({ length: count }, (_, i) => make(i));
export const clamp = (x: number, low: number, high: number): number => Math.min(high, Math.max(low, x));
/** The remainder that is never negative. */
export const modulo = (a: number, n: number): number => ((a % n) + n) % n;

/** The point at a radius and an angle. */
export const at = (radius: number, angle: number): Point => [
  round(radius * Math.sin((angle * Math.PI) / 180)),
  round(-radius * Math.cos((angle * Math.PI) / 180)),
];
const place = (radius: number, angle: number): string => at(radius, angle).join(" ");

/** Whether text at this angle must be turned over to be the right way up. */
export const isBelow = (angle: number): boolean => {
  const turned = modulo(angle, 360);
  return turned > 95 && turned < 265;
};

const hoop = (r: number): string => `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
export const ring = (outer: number, inner: number, fill: string, more = ""): string =>
  `<path d="${hoop(outer)}${hoop(inner)}" fill-rule="evenodd" fill="${fill}" ${more}/>`;
export const disc = (radius: number, fill: string, more = "", [x, y]: Point = [0, 0]): string =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" ${more}/>`;

/** The outline of part of a ring. */
export const sector = (outer: number, inner: number, from: number, to: number): string => {
  const large = to - from > 180 ? 1 : 0;
  return (
    `M${place(outer, from)}A${outer} ${outer} 0 ${large} 1 ${place(outer, to)}` +
    `L${place(inner, to)}A${inner} ${inner} 0 ${large} 0 ${place(inner, from)}Z`
  );
};

/** Radial lines at each angle, as one path. */
export const spokes = (outer: number, inner: number, angles: readonly number[]): string =>
  angles.map((angle) => `M${place(inner, angle)}L${place(outer, angle)}`).join("");
export const divisions = (count: number): number[] => range(count, (i) => (i * 360) / count);

export interface LabelOptions {
  readonly fill?: string;
  /** Names the text, so that `parts` can find it. */
  readonly part?: string;
  readonly more?: string;
}
/** Text centred on a point. */
export const label = (
  text: string,
  [x, y]: Point,
  size: number,
  { fill, part, more = "" }: LabelOptions = {},
): string => {
  const colour = fill === undefined ? "" : ` fill="${fill}"`;
  const name = part === undefined ? "" : ` data-part="${part}"`;
  return `<text x="${x}" y="${round(y + size * 0.35)}" font-size="${size}" text-anchor="middle"${colour}${name} ${more}>${text}</text>`;
};

export interface ArcTextOptions {
  /** Sets the text to be read from below the centre. */
  readonly flip?: boolean;
  readonly className?: string;
  /** Names the text, so that `parts` can find it. */
  readonly part?: string;
  /** Degrees of arc allowed on each side of the middle. */
  readonly span?: number;
}
let serial = 0;
/** Text along a circle, centred on an angle. */
export const arcText = (
  text: string,
  radius: number,
  angle: number,
  size: number,
  options: ArcTextOptions = {},
): string => {
  const { flip = false, className = "", part, span = 60 } = options;
  serial += 1;
  const id = `arc-${serial}`;
  const r = flip ? radius + size * 0.35 : radius - size * 0.35;
  const [from, to] = flip ? [angle + span, angle - span] : [angle - span, angle + span];
  const name = part === undefined ? "" : ` data-part="${part}"`;
  return (
    `<path id="${id}" fill="none" d="M${place(r, from)}A${r} ${r} 0 0 ${flip ? 0 : 1} ${place(r, to)}"/>` +
    `<text class="${className}" font-size="${size}" text-anchor="middle">` +
    `<textPath href="#${id}" startOffset="50%"${name}>${text}</textPath></text>`
  );
};

/**
 * A whiplash line: one or more Bézier curves whose width swells and then tapers. The points are the start, then two
 * controls and an end for each curve.
 */
export const whiplash = (points: readonly Point[], width: number, from = 0.12, to = 0.05): string => {
  const STEPS = 22;
  const PEAK = 0.35;
  const curves = (points.length - 1) / 3;
  const left: string[] = [];
  const right: string[] = [];
  for (let step = 0; step <= STEPS * curves; step++) {
    const curve = Math.min(curves - 1, Math.floor(step / STEPS));
    const [a, b, c, d] = points.slice(curve * 3, curve * 3 + 4);
    if (a === undefined || b === undefined || c === undefined || d === undefined) {
      throw new Error("A whiplash line needs three more points for each curve.");
    }
    const t = step / STEPS - curve;
    const u = 1 - t;
    const bezier = (k: 0 | 1): number => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
    const slope = (k: 0 | 1): number =>
      3 * u * u * (b[k] - a[k]) + 6 * u * t * (c[k] - b[k]) + 3 * t * t * (d[k] - c[k]);
    const along = step / (STEPS * curves);
    const swell =
      along < PEAK
        ? from + (1 - from) * Math.sin(((along / PEAK) * Math.PI) / 2)
        : to + (1 - to) * Math.cos((((along - PEAK) / (1 - PEAK)) * Math.PI) / 2);
    const half = (width * swell) / 2 / (Math.hypot(slope(0), slope(1)) || 1);
    left.push(`${round(bezier(0) - slope(1) * half)} ${round(bezier(1) + slope(0) * half)}`);
    right.unshift(`${round(bezier(0) + slope(1) * half)} ${round(bezier(1) - slope(0) * half)}`);
  }
  return `M${[...left, ...right].join("L")}Z`;
};

const channels = (colour: string): number[] => [1, 3, 5].map((i) => Number.parseInt(colour.slice(i, i + 2), 16));
/** A colour part of the way from one to another. Colours are written `#rrggbb`. */
export const mix = (from: string, to: string, t: number): string => {
  const end = channels(to);
  const mixed = channels(from).map((value, i) => Math.round(value + ((end[i] ?? value) - value) * t));
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
};

export type Stop = readonly [offset: number, colour: string, opacity?: number];
export const stops = (list: readonly Stop[]): string =>
  list
    .map(
      ([offset, colour, opacity = 1]) => `<stop offset="${offset}" stop-color="${colour}" stop-opacity="${opacity}"/>`,
    )
    .join("");

export interface Metal {
  readonly dark: string;
  readonly mid: string;
  readonly light: string;
  readonly shine: string;
  /** How many times the light repeats round the plate. */
  readonly turns: number;
  /** Where the light starts, in turns. */
  readonly offset: number;
}
/** A pattern of turned and polished metal, with the light running round it. */
export const metal = (id: string, { dark, mid, light, shine, turns, offset }: Metal): string => {
  const SIZE = 700;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (context === null) {
    return `<linearGradient id="${id}" x2="1" y2="1">${stops([
      [0, light],
      [0.5, mid],
      [1, dark],
    ])}</linearGradient>`;
  }
  const middle = SIZE / 2;
  const light360 = context.createConicGradient(offset * 2 * Math.PI, middle, middle);
  const wave: readonly (readonly [number, string])[] = [
    [0, mid],
    [0.13, dark],
    [0.24, mid],
    [0.36, light],
    [0.42, shine],
    [0.47, light],
    [0.6, mid],
    [0.74, dark],
    [0.86, mid],
    [0.94, light],
    [1, mid],
  ];
  for (const turn of range(turns, (i) => i)) {
    for (const [position, colour] of wave) {
      light360.addColorStop(clamp((turn + position) / turns, 0, 1), colour);
    }
  }
  context.fillStyle = light360;
  context.fillRect(0, 0, SIZE, SIZE);
  // The fine circles left by the lathe. The same every time, so that the clock always looks the same.
  let seed = 7;
  for (let radius = 1; radius < SIZE * 0.71; radius += 1.5) {
    seed = (seed * 16807) % 2147483647;
    context.strokeStyle = `rgba(${seed % 2 === 0 ? "255,255,255" : "0,0,0"},${(seed % 100) / 2000})`;
    context.beginPath();
    context.arc(middle, middle, radius, 0, 2 * Math.PI);
    context.stroke();
  }
  return (
    `<pattern id="${id}" patternUnits="userSpaceOnUse" x="-500" y="-500" width="1000" height="1000">` +
    `<image href="${canvas.toDataURL("image/jpeg", 0.92)}" width="1000" height="1000"/></pattern>`
  );
};

/** The parts of a drawing that have a data-part name. Asking for one that is not there is an error. */
export const parts = (root: Element): ((name: string) => SVGElement) => {
  const found = new Map<string, SVGElement>();
  for (const node of root.querySelectorAll<SVGElement>("[data-part]")) {
    found.set(node.dataset.part ?? "", node);
  }
  return (name) => {
    const node = found.get(name);
    if (node === undefined) {
      throw new Error(`The face has no part called ${name}.`);
    }
    return node;
  };
};

/** Sets an attribute, unless it has that value already. */
export const setAttribute = (node: Element, name: string, value: string): void => {
  if (node.getAttribute(name) !== value) {
    node.setAttribute(name, value);
  }
};

/** A part that turns about the centre. It eases to its angle by the shorter way. */
export class Turner {
  readonly #nodes: readonly Element[];
  #angle: number | null = null;

  constructor(...nodes: readonly Element[]) {
    this.#nodes = nodes;
  }

  get angle(): number {
    return this.#angle ?? 0;
  }

  /** Returns whether it is still on its way. */
  turnTo(target: number, ease: number): boolean {
    const gap = this.#angle === null ? 0 : modulo(target - this.#angle + 180, 360) - 180;
    const arrived = this.#angle === null || ease >= 1 || Math.abs(gap) < 0.02;
    this.#angle = arrived ? target : this.angle + gap * ease;
    for (const node of this.#nodes) {
      setAttribute(node, "transform", `rotate(${round(this.#angle)})`);
    }
    return !arrived;
  }
}
