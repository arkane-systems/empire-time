// The web: a weavetime clock. A weavespider reads the pulse from the mesh outside and ties a knot for each, on a web of
// glass hung across a window in a pale stone room. One of the designs that are kept in docs/designs/clock-faces.
import type { ClockState } from "../state.ts";
import type { Face, MoveFace } from "./face.ts";
import {
  at,
  clamp,
  disc,
  divisions,
  mix,
  type Point,
  parts,
  range,
  ring,
  round,
  type Stop,
  setAttribute,
  spokes,
  stops,
} from "./kit.ts";
import {
  CYCLE,
  GROUP,
  KILOPULSES,
  knotAt,
  MEGAPULSES,
  MESH,
  type Pane,
  PULSES,
  ROAD,
  ripplesAt,
} from "./weavespider-places.ts";
import { type Hung, ROLL_SHRINK, ROLL_TURN, Weaver, type WebName } from "./weavespider-walk.ts";

const BRASS_LINE = "#4d3310";
const INK = "#4c5870";
/** The height at which the wall meets the floor. */
const FLOOR = 384;
const REACH = 150;

/** From infra at the rim to ultra at the hub. Dark enough to be seen against a pale sky. */
const SPECTRUM = [
  "#a8405a",
  "#b9553f",
  "#b3722c",
  "#8d8431",
  "#4f8a4d",
  "#2c8a72",
  "#25839a",
  "#2f70b0",
  "#4459b4",
  "#5f4bb0",
  "#7a449f",
  "#8c3f86",
] as const;
const colourAt = (knot: number): string => {
  const place = Math.min(10.999, (knot / GROUP) * 11);
  const i = Math.floor(place);
  return mix(SPECTRUM[i] ?? SPECTRUM[0], SPECTRUM[i + 1] ?? SPECTRUM[11], place - i);
};

const path = (points: readonly Point[]): string => `M${points.map((point) => point.join(" ")).join("L")}`;
/** A dot at each point, which a round line end draws. */
const dots = (points: readonly Point[]): string => points.map((point) => `M${point.join(" ")}h.01`).join("");

const rigging = ({ rim, hub }: Pane, every: number): string => {
  const angles = divisions(144).filter((_, i) => i % 12 !== 0 && i % every === 0);
  return `<path d="${spokes(rim, hub, angles)}" stroke="#5d6d8c" stroke-width=".7" opacity=".3"/>`;
};
const mainSpokes = (outer: number, inner: number, width: number): string => {
  const lines = spokes(outer, inner, divisions(12));
  return (
    `<path d="${lines}" stroke="#53647f" stroke-width="${width}" opacity=".62"/>` +
    `<path d="${lines}" stroke="#fff" stroke-width="${width * 0.4}" transform="translate(-.5 -.5)" opacity=".9"/>`
  );
};

interface ThreadStyle {
  readonly width: number;
  readonly beads?: number;
  /** One line alone, for the shadow on the floor. */
  readonly plain?: boolean;
}
/** The spun part of one web. It is kept in scallops, so that a new knot redraws only the last of them. */
class SpunWeb {
  readonly #node: Element;
  readonly #pane: Pane;
  readonly #style: ThreadStyle;
  #knots = 0;

  constructor(node: Element, pane: Pane, style: ThreadStyle) {
    this.#node = node;
    this.#pane = pane;
    this.#style = style;
  }

  show({ knots, rolled }: Hung): void {
    if (knots !== this.#knots) {
      const first = Math.floor(Math.min(knots, this.#knots) / 12);
      while (this.#node.children.length > Math.max(first, Math.ceil(knots / 12))) {
        this.#node.lastElementChild?.remove();
      }
      for (let i = first; i * 12 < knots; i++) {
        let scallop = this.#node.children[i];
        if (scallop === undefined) {
          scallop = document.createElementNS("http://www.w3.org/2000/svg", "g");
          this.#node.append(scallop);
        }
        scallop.innerHTML = this.#scallop(i * 12, Math.min(knots, i * 12 + 12));
      }
      this.#knots = knots;
    }
    const turn = `rotate(${round(ROLL_TURN * rolled)}) scale(${round(1 - ROLL_SHRINK * rolled)})`;
    setAttribute(this.#node, "transform", turn);
  }

  #scallop(from: number, to: number): string {
    const { width, beads, plain = false } = this.#style;
    const points = range(to - from + 1, (i) => knotAt(this.#pane, from + i));
    const line = path(points);
    const colour = colourAt(from);
    if (plain) {
      return `<path d="${line}" stroke="${colour}" stroke-width="${width}"/>`;
    }
    const shine =
      beads === undefined
        ? `<path d="${line}" stroke="#fff" stroke-width="${width * 0.35}" transform="translate(-.4 -.5)" opacity=".8"/>`
        : `<path d="${dots(points)}" stroke="${colour}" stroke-width="${beads}" opacity=".85"/>` +
          `<path d="${dots(points)}" stroke="#fff" stroke-width="${beads * 0.42}" transform="translate(-.7 -.8)" opacity=".95"/>`;
    return (
      `<path d="${line}" stroke="${colour}" stroke-width="${width * 2.6}" opacity=".2"/>` +
      `<path d="${line}" stroke="${colour}" stroke-width="${width}" opacity=".92"/>${shine}`
    );
  }
}

/** Half a leg's joints, from the hip to the foot, for the right-hand side. */
const LEGS: readonly (readonly [Point, Point, Point, Point])[] = [
  [
    [5, -40],
    [17, -58],
    [21, -74],
    [15, -86],
  ],
  [
    [7, -37],
    [27, -48],
    [39, -60],
    [44, -73],
  ],
  [
    [7, -33],
    [27, -31],
    [41, -25],
    [50, -15],
  ],
  [
    [5, -30],
    [20, -17],
    [27, 0],
    [25, 15],
  ],
];
interface Leg {
  readonly name: string;
  readonly hip: Point;
  /** Which way it swings to step forward. The legs step four at a time. */
  readonly forward: 1 | -1;
  readonly drawing: string;
}
const legs: readonly Leg[] = LEGS.flatMap((joints, pair) =>
  ([-1, 1] as const).map((side): Leg => {
    const [hip, knee, ankle, foot] = joints.map(([x, y]): Point => [x * side, y]) as [Point, Point, Point, Point];
    // The foot ends in smaller legs, and those in smaller ones still.
    const branches = (from: Point, angle: number, length: number, depth: number): Point[][] =>
      depth === 0
        ? []
        : [-38, 0, 38].flatMap((turn) => {
            const [x, y] = at(length, angle + turn);
            const to: Point = [round(from[0] + x), round(from[1] + y)];
            return [[from, to], ...branches(to, angle + turn, length * 0.45, depth - 1)];
          });
    const outwards = (Math.atan2(foot[0] - ankle[0], ankle[1] - foot[1]) * 180) / Math.PI;
    const limb = path([hip, knee, ankle, foot]);
    const drawing =
      `<g stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${branches(foot, outwards, 5, 2).map(path).join("")}" stroke="#6b4a19" stroke-width="1"/>` +
      `<path d="${limb}" stroke="${BRASS_LINE}" stroke-width="4"/><path d="${limb}" stroke="#c8943f" stroke-width="2.5"/>` +
      `<path d="${limb}" stroke="#fff0c4" stroke-width=".8" transform="translate(-.5 -.6)"/></g>` +
      [knee, ankle]
        .map((joint) => disc(2.3, "url(#ws-brass)", `stroke="${BRASS_LINE}" stroke-width=".7"`, joint))
        .join("");
    const leading = (pair + (side > 0 ? 1 : 0)) % 2 === 0;
    return { name: `leg${pair}${side > 0 ? "r" : "l"}`, hip, forward: leading === side > 0 ? -1 : 1, drawing };
  }),
);

/** The weavespider, facing up, with its spinneret at the origin, and the ball in which it carries a finished web. */
const spider = (): string => {
  const line = `stroke="${BRASS_LINE}" stroke-width="1.2"`;
  const windings = range(
    6,
    (i) =>
      `<ellipse rx="8" ry="${round(2 + i * 1.1)}" fill="none" stroke="${SPECTRUM[i * 2]}" stroke-width="1.3" transform="rotate(${i * 31})"/>`,
  );
  return (
    `<g data-part="ball">${disc(9, "#f4f6fa", 'stroke="#6f7fa0" stroke-width="1"')}${windings.join("")}</g>` +
    legs.map(({ name, drawing }) => `<g data-part="${name}">${drawing}</g>`).join("") +
    `<path d="M-3.5 -1L0 3L3.5 -1Z" fill="#8a5f22" stroke="${BRASS_LINE}" stroke-width=".8"/>` +
    `<ellipse cy="-15" rx="13" ry="16.5" fill="url(#ws-brass)" ${line}/><ellipse cy="-37.5" rx="8" ry="8.5" fill="url(#ws-brass)" ${line}/>` +
    `<path d="M-3.4 -45.5L-2.4 -50M3.4 -45.5L2.4 -50" stroke="${BRASS_LINE}" stroke-width="1.6" stroke-linecap="round"/>` +
    '<path d="M-2.6 -42.6h.01M2.6 -42.6h.01" stroke="#2a1b08" stroke-width="2.6" stroke-linecap="round"/>' +
    // The hourglass, engraved and enamelled: this one keeps the time.
    '<path d="M-5.6 -23.5H5.6L.9 -15L5.6 -6.5H-5.6L-.9 -15Z" fill="#b3122b" stroke="#fbe3a6" stroke-width="1" stroke-linejoin="round"/>'
  );
};

const upright = (id: string, list: readonly Stop[]): string =>
  `<linearGradient id="${id}" x2="0" y2="1">${stops(list)}</linearGradient>`;
const definitions = (): string => `<defs>
  ${upright("ws-wall", [
    [0, "#e4e5ea"],
    [0.45, "#f4f2ee"],
    [1, "#e9e6e1"],
  ])}
  ${upright("ws-floor", [
    [0, "#cfd1d8"],
    [1, "#ebe9e6"],
  ])}
  ${upright("ws-reveal", [
    [0, "#b9bfcc"],
    [0.5, "#dcdee4"],
    [1, "#ffffff"],
  ])}
  ${upright("ws-cut", [
    [0, "#39445a"],
    [1, "#5a6780"],
  ])}
  <radialGradient id="ws-sky" cx=".5" cy=".62" r=".7">${stops([
    [0, "#fbfaf6"],
    [0.55, "#e9eef4"],
    [1, "#cfdae8"],
  ])}</radialGradient>
  <radialGradient id="ws-brass" cx=".34" cy=".28" r=".85">${stops([
    [0, "#fff6d8"],
    [0.35, "#e2b45c"],
    [0.8, "#a26f27"],
    [1, "#6d4715"],
  ])}</radialGradient>
  <radialGradient id="ws-dew" cx=".4" cy=".34" r=".75">${stops([
    [0, "#ffffff"],
    [0.45, "#cfe6f4"],
    [1, "#4d86ad"],
  ])}</radialGradient>
  <radialGradient id="ws-pool">${stops([
    [0, "#ffffff"],
    [0.8, "#ffffff", 0.85],
    [1, "#ffffff", 0],
  ])}</radialGradient>
  <radialGradient id="ws-halo">${stops([
    [0, "#ffffff", 0.55],
    [0.76, "#ffffff", 0.52],
    [0.88, "#ffffff", 0.25],
    [1, "#ffffff", 0],
  ])}</radialGradient>
  <radialGradient id="ws-beacon">${stops([
    [0, "#7f93b5", 0.72],
    [0.4, "#7f93b5", 0.62],
    [0.7, "#7f93b5", 0.25],
    [1, "#7f93b5", 0],
  ])}</radialGradient>
  <filter id="ws-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1"/></filter>
  <filter id="ws-shade" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="3" dy="5" stdDeviation="3" flood-color="#2c3550" flood-opacity=".35"/></filter>
  <clipPath id="ws-great"><circle r="${PULSES.radius}"/></clipPath><clipPath id="ws-small"><circle r="${KILOPULSES.radius}"/></clipPath>
</defs>`;

/** The joints between the stones: long courses in the wall, and wedges round the great window. */
const masonry = (): string => {
  const wedge = PULSES.radius + 74;
  const courses = [-430, -262, -94, 74, 242];
  const insideWedge = (y: number): number => Math.sqrt(Math.max(0, wedge ** 2 - (y - PULSES.y) ** 2));
  const long = courses.map((y) => {
    const x = round(insideWedge(y));
    return x > 0 ? `M-500 ${y}H${-x}M${x} ${y}H500` : `M-500 ${y}H500`;
  });
  const short = courses.slice(0, 3).map((y, i) => {
    const [x, below] = [i % 2 === 0 ? 408 : 452, courses[i + 1] ?? y];
    return `M${-x} ${y}V${below}M${x} ${y}V${below}`;
  });
  const wedges = `<g transform="translate(${PULSES.x} ${PULSES.y})"><circle r="${wedge}"/><path d="${spokes(
    wedge,
    PULSES.radius + 22,
    divisions(12).map((angle) => angle + 15),
  )}"/></g>`;
  const joints = `<path d="${long.join("")}${short.join("")}"/>${wedges}`;
  return (
    `<g fill="none" stroke="#fff" stroke-width="1.6" transform="translate(0 1.8)">${joints}</g>` +
    `<g fill="none" stroke="#c6cad3" stroke-width="1.3">${joints}</g>`
  );
};

const meshLines = MESH.links.map(path).join("");
/** A round window, cut deep into the wall. */
const windowIn = ({ x, y, radius }: Pane, depth: number, inside: string): string =>
  `<g transform="translate(${x} ${y})">${ring(radius + depth + 3, radius + depth, "#fff", 'opacity=".9"')}` +
  `${ring(radius + depth, radius, "url(#ws-reveal)")}${ring(radius + 1.5, radius - 0.5, "#8d97ab", 'opacity=".7"')}` +
  `${disc(radius, "url(#ws-sky)")}${inside}</g>`;

const smallWindow = (name: WebName, pane: Pane): string => {
  const mesh = `<g clip-path="url(#ws-small)"><g filter="url(#ws-soft)" transform="translate(${-pane.x / 4} 60)"><path d="${meshLines}" stroke="#7f93b5" stroke-width="1.2" opacity=".26"/></g></g>`;
  const dew = range(GROUP / CYCLE, (i) =>
    disc(2.7, "url(#ws-dew)", `data-part="dew${i}" stroke="#2f6790" stroke-width=".7"`, knotAt(pane, i * CYCLE)),
  );
  return windowIn(
    pane,
    13,
    `${mesh}${mainSpokes(pane.radius, 8, 1.1)}${rigging(pane, 4)}${ring(9, 7.6, "#53647f", 'opacity=".6"')}` +
      `<g data-part="${name}" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>` +
      // The newest knot, which is the one being counted now.
      `<g data-part="${name}-newest">${disc(3.4, "url(#ws-brass)", `stroke="${BRASS_LINE}" stroke-width=".8"`)}</g>` +
      // Dew settles at every dawn. The newest drop lies over the brass knot.
      (pane === KILOPULSES ? dew.join("") : ""),
  );
};

/** The light that a window lets in on the floor, with the shadow of its web. */
const pool = (name: WebName, { x, radius }: Pane, inner: number): string =>
  `<g transform="matrix(.84 0 .16 .17 ${round(x * 0.99 + 8)} 442)">${disc(radius, "url(#ws-pool)", 'opacity=".95"')}` +
  `<g opacity=".55">${mainSpokes(radius, inner, 4)}<g data-part="${name}-shadow" fill="none"></g></g></g>`;

const road = (): string => {
  const threads = Object.values(ROAD);
  const line = threads.map(([from, control, to]) => `M${from.join(" ")}Q${control.join(" ")} ${to.join(" ")}`).join("");
  const rings = threads.flatMap(([from, , to]) => [from, to]);
  return (
    `<g fill="none"><path d="${line}" stroke="#2c3550" stroke-width="2.4" opacity=".16" transform="translate(4 7)" filter="url(#ws-soft)"/>` +
    `<path d="${line}" stroke="#7485a3" stroke-width="1.7"/><path d="${line}" stroke="#fff" stroke-width=".8" transform="translate(-.4 -.6)"/></g>` +
    rings.map((end) => disc(3.4, "#fff", 'stroke="#7485a3" stroke-width="1.4"', end)).join("")
  );
};

const UNITS = ["gigapulses", "megapulses", "kilopulses", "pulses"] as const;
const FIGURE_WIDTH = 47;
const GROUP_WIDTH = 237;
const groupMiddle = (i: number): number => (i - 1.5) * GROUP_WIDTH;
/** The time, cut into the wall: a light edge, a dark one, and the cut itself. */
const inscription = (): string => {
  const layers = [
    ["#fff", 2],
    ["#1f283b", -1],
    ["url(#ws-cut)", 0],
  ] as const;
  return UNITS.map((unit, i) => {
    const figures = layers.map(
      ([fill, down], layer) =>
        `<text class="figures" data-part="figures${i}-${layer}" y="${333 + down}" font-size="79" fill="${fill}"></text>`,
    );
    const point = i === 0 ? "" : disc(5, INK, "", [groupMiddle(i) - GROUP_WIDTH / 2, 328]);
    return `${figures.join("")}${point}<text class="unit" x="${groupMiddle(i)}" y="364" font-size="19" fill="${INK}">${unit}</text>`;
  }).join("");
};
const LAYER_SHIFTS = [1.6, -0.8, 0] as const;

const scenery = (): string =>
  `${definitions()}<rect x="-500" y="-500" width="1000" height="${FLOOR + 500}" fill="url(#ws-wall)"/>` +
  `<rect x="-500" y="${FLOOR}" width="1000" height="${500 - FLOOR}" fill="url(#ws-floor)"/>${masonry()}` +
  `<path d="M-500 ${FLOOR}H500" stroke="#aeb4c0" stroke-width="2"/><path d="M-500 ${FLOOR - 9}H500" stroke="#fff" stroke-width="2"/>` +
  `${pool("pulses", PULSES, 20)}${pool("kilopulses", KILOPULSES, 8)}${pool("megapulses", MEGAPULSES, 8)}` +
  windowIn(
    PULSES,
    20,
    `<g clip-path="url(#ws-great)"><g filter="url(#ws-soft)"><path d="${meshLines}" stroke="#7f93b5" stroke-width="1.3" opacity=".34"/></g></g>`,
  ) +
  `${smallWindow("kilopulses", KILOPULSES)}${smallWindow("megapulses", MEGAPULSES)}${road()}<g text-anchor="middle">${inscription()}</g>`;

const rippleLines = (): string =>
  `<g stroke-width="2.8" stroke-linecap="round">${MESH.links.map((link, i) => `<path data-part="link${i}" d="${path(link)}" display="none"/>`).join("")}</g>`;

const greatWeb = (): string => {
  const beacons = MESH.beacons.map(
    (place) => disc(10.5, "url(#ws-halo)", "", place) + disc(4, "url(#ws-beacon)", "", place),
  );
  // Four of the spokes are moored to beacons, so that the clock hangs from the network.
  const moorings = [30, 120, 210, 300].map((angle) => {
    const place = at(276, angle);
    return `${disc(12, "#fff", 'opacity=".6"', place)}${disc(6.5, "#fff", 'stroke="#8ea2c4" stroke-width="1"', place)}${disc(3, "#4459b4", "", place)}`;
  });
  return (
    `${beacons.join("")}${moorings.join("")}${mainSpokes(PULSES.radius, 20, 1.6)}${rigging(PULSES, 1)}${ring(21, 18.5, "#53647f", 'opacity=".6"')}` +
    '<g data-part="pulses" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>' +
    '<path data-part="loose" stroke-width="1.15" stroke-linecap="round"/><circle data-part="glint" fill="none" stroke-width="1.4"/>'
  );
};

/**
 * One sheet of the drawing, laid over the last. A browser paints each by itself, so what moves on one does not make it
 * paint the others again. On a single sheet this face is far too slow.
 */
const sheet = (box: HTMLElement, [x, y]: Point, size: number, view: Point, content: string): SVGSVGElement => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `${view.join(" ")} ${size} ${size}`);
  svg.style.cssText = `position:absolute;overflow:hidden;will-change:transform;left:${(x + 500) / 10}%;top:${(y + 500) / 10}%;width:${size / 10}%;height:${size / 10}%`;
  svg.innerHTML = content;
  box.append(svg);
  return svg;
};

const draw = (box: HTMLElement): MoveFace => {
  const { x, y, radius } = PULSES;
  sheet(box, [-500, -500], 1000, [-500, -500], scenery());
  for (const content of [rippleLines(), greatWeb()]) {
    sheet(box, [x - radius, y - radius], radius * 2, [-radius, -radius], content).style.borderRadius = "50%";
  }
  const corner: Point = [-REACH / 2, -REACH / 2];
  // The spider's sheet is small, and is moved whole.
  const walker = sheet(
    box,
    corner,
    REACH,
    corner,
    `<g filter="url(#ws-shade)"><g data-part="spider">${spider()}</g></g>`,
  );

  const part = parts(box);
  const show = (name: string, visible: boolean): void =>
    setAttribute(part(name), "display", visible ? "inline" : "none");
  const webs = [
    { name: "pulses", pane: PULSES, style: { width: 1.15, beads: 3.7 }, shadow: 2.4 },
    { name: "kilopulses", pane: KILOPULSES, style: { width: 1.5 }, shadow: 2 },
    { name: "megapulses", pane: MEGAPULSES, style: { width: 1.5 }, shadow: 2 },
  ] as const;
  const hanging = webs.map(({ name, pane, style, shadow }) => ({
    name,
    drawings: [
      new SpunWeb(part(name), pane, style),
      new SpunWeb(part(`${name}-shadow`), pane, { width: shadow, plain: true }),
    ],
  }));
  const links = MESH.links.map(([[ax, ay], [bx, by]], i) => ({
    node: part(`link${i}`),
    x: (ax + bx) / 2,
    y: (ay + by) / 2,
  }));

  const drawRipples = (pulse: number, passed: number, alive: boolean): void => {
    const ripples = alive ? ripplesAt(pulse, passed) : [];
    for (const { node, x: linkX, y: linkY } of links) {
      let brightest = 0;
      let colour = "";
      for (const { from, front, strength } of ripples) {
        const gap = linkX * from[0] + linkY * from[1] - front;
        const light = 0.55 * strength * Math.exp(-((gap / 46) ** 2));
        if (light > brightest) {
          brightest = light;
          colour = SPECTRUM[clamp(Math.round(5.5 + gap / 14), 0, 11)] ?? "";
        }
      }
      const lit = brightest > 0.03;
      setAttribute(node, "display", lit ? "inline" : "none");
      if (lit) {
        setAttribute(node, "stroke", colour);
        setAttribute(node, "opacity", String(round(brightest)));
      }
    }
  };

  const drawFigures = (groups: readonly string[]): void => {
    groups.forEach((figures, i) => {
      if (part(`figures${i}-0`).textContent === figures) {
        return;
      }
      LAYER_SHIFTS.forEach((shift, layer) => {
        // Each figure has a place of its own, so that none moves when its neighbour changes.
        const places = range(figures.length, (k) =>
          round(groupMiddle(i) + shift + (k - (figures.length - 1) / 2) * FIGURE_WIDTH),
        );
        const node = part(`figures${i}-${layer}`);
        node.textContent = figures;
        setAttribute(node, "x", places.join(" "));
      });
    });
  };

  const weaver = new Weaver();
  return ({ weave, instant }: ClockState, ease) => {
    // The page asks for everything to be put straight in place when motion is to be reduced.
    const alive = ease < 1;
    const scene = weaver.moveTo(weave, alive);
    for (const { name, drawings } of hanging) {
      for (const drawing of drawings) {
        drawing.show(scene[name]);
      }
    }
    for (const [name, pane] of [
      ["kilopulses", KILOPULSES],
      ["megapulses", MEGAPULSES],
    ] as const) {
      const { knots, rolled } = scene[name];
      setAttribute(part(`${name}-newest`), "transform", `translate(${knotAt(pane, knots).join(" ")})`);
      show(`${name}-newest`, rolled === 0);
    }
    const { knots: kilopulses, rolled } = scene.kilopulses;
    // A new drop takes a while to form.
    const formed = alive ? clamp((weave.pulse + weave.part - 6) / 14, 0, 1) : 1;
    for (const i of range(GROUP / CYCLE, (drop) => drop)) {
      show(`dew${i}`, i * CYCLE <= kilopulses && rolled === 0);
      setAttribute(part(`dew${i}`), "r", String(round(2.7 * (i * CYCLE === weave.kilo ? formed : 1))));
    }

    // The thread that is not tied yet, and a glint from the knot that has just been.
    const knots = scene.pulses.knots;
    const knot = knotAt(PULSES, knots);
    show("loose", scene.spinning);
    if (scene.spinning) {
      const end: Point = [round(scene.spot[0] - x), round(scene.spot[1] - y)];
      setAttribute(part("loose"), "d", path([knot, end]));
      setAttribute(part("loose"), "stroke", colourAt(knots));
    }
    const fading = weave.part / 0.45;
    const glinting = alive && scene.inStep && fading < 1;
    show("glint", glinting);
    if (glinting) {
      const glint = part("glint");
      setAttribute(glint, "cx", String(knot[0]));
      setAttribute(glint, "cy", String(knot[1]));
      setAttribute(glint, "r", String(round(3 + 11 * fading)));
      setAttribute(glint, "stroke", colourAt(knots));
      setAttribute(glint, "opacity", String(round(0.8 * (1 - fading))));
    }

    // The spider's middle, not its spinneret, is the middle of its sheet.
    const [middleX, middleY] = at(26 * scene.scale, scene.heading);
    const percent = (value: number): string => `${round((value / REACH) * 100)}%`;
    walker.style.transform = `translate(${percent(scene.spot[0] + middleX)}, ${percent(scene.spot[1] + middleY)})`;
    setAttribute(
      part("spider"),
      "transform",
      `translate(${-middleX} ${-middleY}) rotate(${round(scene.heading)}) scale(${round(scene.scale)})`,
    );
    const ahead = scene.stride < 0.5 ? 0.5 - 2 * scene.stride : 2 * scene.stride - 1.5;
    for (const { name, hip, forward } of legs) {
      setAttribute(part(name), "transform", `rotate(${round(forward * ahead * scene.swing)} ${hip.join(" ")})`);
    }
    show("ball", scene.carried > 0);
    setAttribute(part("ball"), "transform", `translate(0 ${round(9 * scene.carried)}) scale(${round(scene.carried)})`);

    drawRipples(weave.pulse, weave.part, alive);
    drawFigures(instant.toWeavetimeString().split("."));
    return alive;
  };
};

export const weavespider: Face = {
  id: "weavespider",
  draw,
  describe: ({ instant }) => {
    const [giga, mega, kilo] = instant.toWeavetimeString().split(".");
    return `A weavetime clock showing ${giga} gigapulses, ${Number(mega)} megapulses and ${Number(kilo)} kilopulses`;
  },
};
