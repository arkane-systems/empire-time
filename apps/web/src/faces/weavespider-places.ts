import { at, clamp, type Point, range, round } from "./kit.ts";

// Where everything on the weavetime face is. Every web holds one group of weavetime, 1,728 knots: 12 turns, each of 12
// scallops, each of 12 knots. It is spun from the rim inwards, clockwise from the top.

export const GROUP = 1728;
/** How many kilopulses make a cycle. It is half a turn of the kilopulse web, so every dawn is on one upright spoke. */
export const CYCLE = 72;
const KNOTS_IN_TURN = 144;
const KNOTS_IN_SCALLOP = 12;
const DEGREES = 360 / KNOTS_IN_TURN;
/** How far a thread sags between the main spokes, as part of its distance from the hub. */
const SAG = 0.055;

/** A round window with a web in it. */
export interface Pane {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** Where the web begins and ends. */
  readonly rim: number;
  readonly hub: number;
}
const SMALL = { y: 118, radius: 118, rim: 103, hub: 27 };
export const PULSES: Pane = { x: 0, y: -175, radius: 290, rim: 256, hub: 66 };
export const KILOPULSES: Pane = { x: 355, ...SMALL };
export const MEGAPULSES: Pane = { x: -355, ...SMALL };

/** Which way a knot is from the hub. */
export const knotAngle = (knot: number): number => knot * DEGREES;
/** Where a knot is tied, measured from the hub. Between two knots, it is the thread that joins them. */
export const knotAt = ({ rim, hub }: Pane, knot: number): Point => {
  const along = (knot % KNOTS_IN_SCALLOP) / KNOTS_IN_SCALLOP;
  const radius = (rim - (knot / GROUP) * (rim - hub)) * (1 - SAG * Math.sin(along * Math.PI));
  return at(radius, knotAngle(knot));
};
/** The knot at a place on a web: the reverse of `knotAt`, for whole knots. */
export const knotFrom = ({ rim, hub }: Pane, [x, y]: Point): number => {
  const angle = (Math.atan2(x, -y) * 180) / Math.PI;
  const place = Math.round((angle + 360) / DEGREES) % KNOTS_IN_TURN;
  const along = (place % KNOTS_IN_SCALLOP) / KNOTS_IN_SCALLOP;
  const radius = Math.hypot(x, y) / (1 - SAG * Math.sin(along * Math.PI));
  const knot = ((rim - radius) / (rim - hub)) * GROUP;
  return Math.round((knot - place) / KNOTS_IN_TURN) * KNOTS_IN_TURN + place;
};
/** The same place, measured from the middle of the picture. */
export const inPicture = (pane: Pane, [x, y]: Point): Point => [pane.x + x, pane.y + y];

/** A thread that hangs between two windows: its start, the control of its curve, and its end. */
export type Thread = readonly [Point, Point, Point];
const edge = (pane: Pane, depth: number, angle: number): Point => {
  const [x, y] = inPicture(pane, at(pane.radius + depth, angle));
  return [round(x), round(y)];
};
const hang = (from: Point, to: Point, [x, y]: Point): Thread => [from, [x, y], to];
const [MAIN_EDGE, KILO_UPPER] = [edge(PULSES, 20, 142), edge(KILOPULSES, 13, 292)];
const [KILO_LOWER, MEGA_EDGE] = [edge(KILOPULSES, 13, 236), edge(MEGAPULSES, 13, 124)];
/** The spider's road, by which a finished web is carried from one window to the next. */
export const ROAD: { readonly short: Thread; readonly long: Thread } = {
  short: hang(MAIN_EDGE, KILO_UPPER, [(MAIN_EDGE[0] + KILO_UPPER[0]) / 2 - 8, KILO_UPPER[1] + 22]),
  long: hang(KILO_LOWER, MEGA_EDGE, [0, KILO_LOWER[1] + 62]),
};

export interface Mesh {
  readonly beacons: readonly Point[];
  readonly links: readonly (readonly [Point, Point])[];
}
const distance = ([a, b]: Point, [c, d]: Point): number => Math.hypot(a - c, b - d);
/** The network outside the windows: beacons scattered without a centre, each joined to its nearest. Always the same. */
export const MESH: Mesh = (() => {
  const RADIUS = PULSES.radius + 20;
  const SPACING = 50;
  let seed = 8161;
  const next = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 * RADIUS - RADIUS;
  };
  const beacons: Point[] = [];
  for (const [x, y] of range(9000, (): Point => [next(), next()])) {
    if (Math.hypot(x, y) < RADIUS && beacons.every((other) => distance([x, y], other) > SPACING)) {
      beacons.push([round(x), round(y)]);
    }
  }
  const links = new Map<string, readonly [Point, Point]>();
  beacons.forEach((beacon, i) => {
    const near = beacons.map((other, k) => ({ other, k })).filter(({ k }) => k !== i);
    near.sort((a, b) => distance(beacon, a.other) - distance(beacon, b.other));
    for (const { other, k } of near.slice(0, 3)) {
      links.set([i, k].sort((a, b) => a - b).join(), i < k ? [beacon, other] : [other, beacon]);
    }
  });
  return { beacons, links: [...links.values()] };
})();

/** A ripple crossing the mesh. */
export interface Ripple {
  /** The way it comes from. */
  readonly from: Point;
  /** How far it still is from the middle, that way. */
  readonly front: number;
  readonly strength: number;
}
/** Each ripple comes from a new quarter, since the mesh has no centre. This angle never brings two alike together. */
const QUARTER = 137.5;
const HORIZON = 320;
/**
 * The ripples there are while a knot is tied: the one that brought it, now passing on, and the next one coming. Each
 * reaches the place of its knot exactly as its pulse begins.
 */
export const ripplesAt = (pulse: number, part: number): readonly [coming: Ripple, passing: Ripple] => {
  const ripple = (knot: number, since: number): Ripple => {
    const from = at(1, (knot % GROUP) * QUARTER);
    const [x, y] = knotAt(PULSES, knot % GROUP);
    const goal = x * from[0] + y * from[1];
    return { from, front: goal - (HORIZON - goal) * since, strength: since < 0 ? 1 : clamp(1 - since / 0.7, 0, 1) };
  };
  return [ripple(pulse + 1, part - 1), ripple(pulse, part)];
};
