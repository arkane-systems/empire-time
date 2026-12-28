// The web: a weavetime clock. A weavespider reads the pulse from the mesh outside
// and ties one knot for each, on a web of glass hung across a window in a pale room.
//
// Every web holds 1,728 knots: 12 turns, each of 12 scallops, each of 12 knots. It is
// spun from the rim inwards, clockwise from the top. The great window counts pulses,
// the right-hand one kilopulses and the left-hand one megapulses.
//
// The figures are always exact. The spider is not always at its web: when a web is
// finished it rolls the web up, carries it to the next window and ties it on there as
// one knot, then hurries back to catch up. That takes about ten pulses.
import { at, circle, clamp, grad, mix, n1, parts, put, radial, range, ring, show, spokes } from "./kit.js";

const GROUP = 1728;
const SECONDS_PER_PULSE = 325 / 432;
/** How many kilopulses make a cycle: half a turn of the kilopulse web. */
const CYCLE = 72;

// From infra at the rim to ultra at the hub. Dark enough to be seen against a pale sky.
const SPECTRUM = ["#a8405a", "#b9553f", "#b3722c", "#8d8431", "#4f8a4d", "#2c8a72", "#25839a", "#2f70b0", "#4459b4", "#5f4bb0", "#7a449f", "#8c3f86"];
const colourAt = (knot) => {
  const t = Math.min(10.999, (knot / GROUP) * 11);
  const i = Math.floor(t);
  return mix(SPECTRUM[i], SPECTRUM[i + 1], t - i);
};

/** Where a knot is tied, on a web from radius `rim` in to radius `hub`. Threads sag a little between the 12 main spokes. */
const knotAt = (knot, rim, hub) => {
  const between = (knot % 12) / 12;
  const r = (rim - (knot / GROUP) * (rim - hub)) * (1 - 0.055 * Math.sin(between * Math.PI));
  return at(r, knot * 2.5);
};

const isMain = (i) => i % 12 === 0;
const rigging = (rim, hub, fine) =>
  `<path d="${spokes(rim, hub, range(144, (i) => i).filter((i) => !isMain(i) && i % fine === 0).map((i) => i * 2.5))}" stroke="#5d6d8c" stroke-width=".7" opacity=".3" fill="none"/>`;
const mainSpokes = (outer, inner, width) => {
  const d = spokes(outer, inner, range(12, (i) => i * 30));
  return `<path d="${d}" stroke="#53647f" stroke-width="${width}" opacity=".62"/><path d="${d}" stroke="#fff" stroke-width="${width * 0.4}" transform="translate(-.5 -.5)" opacity=".9"/>`;
};

/** The spun part of one web. It is kept in scallops, so that a new knot redraws only the last of them. */
class Spun {
  constructor(node, { rim, hub }, { width, beads = 0, plain = false }) {
    Object.assign(this, { node, rim, hub, width, beads, plain, knots: 0 });
  }

  /** Shows the web as far as the given knot. */
  show(knots) {
    if (knots === this.knots) return;
    const first = Math.floor(Math.min(knots, this.knots) / 12);
    for (let i = Math.max(first, Math.ceil(knots / 12)); this.node.children.length > i; ) this.node.lastChild.remove();
    for (let i = first; i * 12 < knots; i++) {
      const piece = this.node.children[i] ?? this.node.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "g"));
      piece.innerHTML = this.scallop(i * 12, Math.min(knots, i * 12 + 12));
    }
    this.knots = knots;
  }

  scallop(from, to) {
    const { width, beads } = this;
    const points = range(to - from + 1, (i) => knotAt(from + i, this.rim, this.hub).join(" "));
    const line = `M${points.join("L")}`;
    const dots = points.map((p) => `M${p}h.01`).join("");
    const colour = colourAt(from);
    if (this.plain) return `<path d="${line}" stroke="${colour}" stroke-width="${width}"/>`;
    return (
      `<path d="${line}" stroke="${colour}" stroke-width="${width * 2.6}" opacity=".2"/>` +
      `<path d="${line}" stroke="${colour}" stroke-width="${width}" opacity=".92"/>` +
      (beads
        ? `<path d="${dots}" stroke="${colour}" stroke-width="${beads}" opacity=".85"/><path d="${dots}" stroke="#fff" stroke-width="${beads * 0.42}" transform="translate(-.7 -.8)" opacity=".95"/>`
        : `<path d="${line}" stroke="#fff" stroke-width="${width * 0.35}" transform="translate(-.4 -.5)" opacity=".8"/>`)
    );
  }

  /** Rolls the web up towards its hub: 0 is hung and 1 is a ball. */
  roll(amount) {
    if (amount) this.node.setAttribute("transform", `rotate(${n1(ROLL * amount)}) scale(${n1(1 - 0.95 * amount)})`);
    else this.node.removeAttribute("transform");
  }
}
/** How far a web turns as it is rolled up, in degrees. */
const ROLL = 260;

/** The same mesh every time, from a small generator of its own. */
const meshOf = (radius, spacing) => {
  let seed = 8161;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const nodes = [];
  for (let tries = 0; tries < 9000; tries++) {
    const p = [(next() * 2 - 1) * radius, (next() * 2 - 1) * radius];
    if (Math.hypot(...p) < radius && nodes.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > spacing)) nodes.push(p.map(n1));
  }
  const links = new Map();
  nodes.forEach((p, i) => {
    const near = nodes.map((q, k) => [Math.hypot(p[0] - q[0], p[1] - q[1]), k]).sort((a, b) => a[0] - b[0]);
    for (const [, k] of near.slice(1, 4)) links.set(`${Math.min(i, k)} ${Math.max(i, k)}`, [nodes[Math.min(i, k)], nodes[Math.max(i, k)]]);
  });
  return { nodes, links: [...links.values()] };
};

/** One leg, which ends in smaller legs, which end in smaller ones still. */
const leg = (points, side) => {
  const [hip, knee, ankle, foot] = points.map(([x, y]) => [x * side, y]);
  const lines = [[hip, knee, ankle, foot]];
  const branch = (from, angle, length, depth) => {
    if (depth === 0) return;
    for (const turn of [-38, 0, 38]) {
      const a = angle + turn;
      const to = [from[0] + Math.sin((a * Math.PI) / 180) * length, from[1] - Math.cos((a * Math.PI) / 180) * length];
      lines.push([from, to]);
      branch(to, a, length * 0.45, depth - 1);
    }
  };
  branch(foot, (Math.atan2(foot[0] - ankle[0], ankle[1] - foot[1]) * 180) / Math.PI, 5, 2);
  return { lines, joints: [knee, ankle] };
};
const LEGS = [
  [[5, -40], [17, -58], [21, -74], [15, -86]],
  [[7, -37], [27, -48], [39, -60], [44, -73]],
  [[7, -33], [27, -31], [41, -25], [50, -15]],
  [[5, -30], [20, -17], [27, 0], [25, 15]],
];
/** The weavespider, facing up, with its spinneret at the origin. It walks on alternate legs, four at a time. */
const spider = () => {
  const legs = LEGS.flatMap((points, i) => [-1, 1].map((side) => ({ ...leg(points, side), side, hip: points[0], pair: (i + (side > 0 ? 1 : 0)) % 2 })));
  const d = (lines) => lines.map((line) => `M${line.map((p) => p.map(n1).join(" ")).join("L")}`).join("");
  const drawLeg = ({ lines, joints, side, hip, pair }) =>
    `<g class="leg" data-side="${side}" data-pair="${pair}" data-hip="${hip[0] * side} ${hip[1]}"><g stroke-linecap="round" stroke-linejoin="round" fill="none">` +
    `<path d="${d(lines.slice(1))}" stroke="#6b4a19" stroke-width="1"/>` +
    [["#4d3310", 4, ""], ["#c8943f", 2.5, ""], ["#fff0c4", 0.8, `transform="translate(-.5 -.6)"`]].map(([colour, width, more]) => `<path d="${d(lines.slice(0, 1))}" stroke="${colour}" stroke-width="${width}" ${more}/>`).join("") +
    `</g>${joints.map((p) => circle(2.3, "url(#wBrass)", `stroke="#4d3310" stroke-width=".7"`, p.map(n1))).join("")}</g>`;
  return (
    // A finished web, rolled up to be carried.
    `<g data-p="ball" display="none"><g>${circle(9, "#f4f6fa", `stroke="#6f7fa0" stroke-width="1"`)}` +
    [0, 2, 4, 6, 8, 10].map((c, i) => `<ellipse rx="8" ry="${2 + i * 1.1}" fill="none" stroke="${SPECTRUM[c]}" stroke-width="1.3" transform="rotate(${i * 31})"/>`).join("") +
    `</g></g>` +
    legs.map(drawLeg).join("") +
    `<path d="M-3.5 -1L0 3L3.5 -1Z" fill="#8a5f22" stroke="#4d3310" stroke-width=".8"/>` +
    `<ellipse cx="0" cy="-15" rx="13" ry="16.5" fill="url(#wBrass)" stroke="#4d3310" stroke-width="1.2"/>` +
    `<ellipse cx="0" cy="-37.5" rx="8" ry="8.5" fill="url(#wBrass)" stroke="#4d3310" stroke-width="1.2"/>` +
    `<path d="M-3.4 -45.5L-2.4 -50M3.4 -45.5L2.4 -50" stroke="#4d3310" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M-2.6 -42.6h.01M2.6 -42.6h.01" stroke="#2a1b08" stroke-width="2.6" stroke-linecap="round"/>` +
    // The hourglass, engraved and enamelled: this one keeps the time.
    `<path d="M-5.6 -23.5H5.6L.9 -15L5.6 -6.5H-5.6L-.9 -15Z" fill="#b3122b" stroke="#fbe3a6" stroke-width="1" stroke-linejoin="round"/>`
  );
};
/** Moves the legs. `stride` runs from 0 to 1 over two steps, and `swing` is how far a leg turns, in degrees. */
const walk = (legs, stride, swing) => {
  const ahead = stride < 0.5 ? 0.5 - 2 * stride : 2 * stride - 1.5;
  for (const node of legs) {
    const { side, pair, hip } = node.dataset;
    node.setAttribute("transform", `rotate(${n1((pair === "0" ? -ahead : ahead) * swing * Number(side))} ${hip})`);
  }
};

const MAIN = { x: 0, y: -175, r: 290, rim: 256, hub: 66 };
const SMALL = { r: 118, rim: 103, hub: 27 };
const KILO = { x: 355, y: 118, ...SMALL };
const MEGA = { x: -355, y: 118, ...SMALL };
const FLOOR = 384;

/** A round window, cut deep into the wall. */
const windowIn = ({ x, y, r }, depth, inside) =>
  `<g transform="translate(${x} ${y})">` +
  ring(r + depth + 3, r + depth, "#fff", `opacity=".9"`) +
  ring(r + depth, r, "url(#wReveal)") +
  ring(r + 1.5, r - 0.5, "#8d97ab", `opacity=".7"`) +
  circle(r, "url(#wSky)") +
  inside +
  `</g>`;

/** The joints between the stones: long courses in the wall, and wedges round the great window. */
const masonry = () => {
  const wedge = MAIN.r + 74;
  const courses = [-430, -262, -94, 74, 242];
  const inWedge = (y) => Math.sqrt(Math.max(0, wedge ** 2 - (y - MAIN.y) ** 2));
  const lines = courses.map((y) => {
    const x = n1(inWedge(y));
    return x ? `M-500 ${y}H${-x}M${x} ${y}H500` : `M-500 ${y}H500`;
  });
  const upright = courses.slice(0, 3).flatMap((y, i) => {
    const x = i % 2 ? 452 : 408;
    return inWedge(y) < x && inWedge(courses[i + 1]) < x ? [`M${-x} ${y}V${courses[i + 1]}M${x} ${y}V${courses[i + 1]}`] : [];
  });
  const round = `<g transform="translate(${MAIN.x} ${MAIN.y})"><circle r="${wedge}"/><path d="${spokes(wedge, MAIN.r + 22, range(12, (i) => i * 30 + 15))}"/></g>`;
  const joints = `<path d="${lines.join("")}${upright.join("")}"/>${round}`;
  return `<g fill="none" stroke="#fff" stroke-width="1.6" transform="translate(0 1.8)">${joints}</g><g fill="none" stroke="#c6cad3" stroke-width="1.3">${joints}</g>`;
};

/** The threads by which a finished web is carried from one window to the next: each is a start, a control and an end. */
const ROAD = (() => {
  const edge = (place, a, r) => at(r, a).map((v, i) => n1(v + (i ? place.y : place.x)));
  const [a, b, c, d] = [edge(MAIN, 142, MAIN.r + 20), edge(KILO, 292, KILO.r + 13), edge(KILO, 236, KILO.r + 13), edge(MEGA, 124, MEGA.r + 13)];
  return { short: [a, [(a[0] + b[0]) / 2 - 8, b[1] + 22], b], long: [c, [0, c[1] + 62], d] };
})();
const road = () => {
  const line = Object.values(ROAD).map(([a, b, c]) => `M${a}Q${b} ${c}`).join("");
  return (
    `<g fill="none"><path d="${line}" stroke="#2c3550" stroke-width="2.4" opacity=".16" transform="translate(4 7)" filter="url(#wSoft)"/>` +
    `<path d="${line}" stroke="#7485a3" stroke-width="1.7"/><path d="${line}" stroke="#fff" stroke-width=".8" transform="translate(-.4 -.6)"/></g>` +
    Object.values(ROAD).flatMap(([a, , c]) => [a, c]).map((p) => circle(3.4, "#fff", `stroke="#7485a3" stroke-width="1.4"`, p)).join("")
  );
};

const smooth = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
/** The spider ties for the first fifth of a pulse, then walks to where the next knot goes. */
const step = (part) => smooth((part - 0.2) / 0.8);
const placed = (place, knot) => knotAt(knot, place.rim, place.hub).map((v, i) => v + (i ? place.y : place.x));
const line = (a, b) => (t) => a.map((v, i) => v + (b[i] - v) * t);
const curve = ([a, b, c]) => (t) => a.map((v, i) => (1 - t) ** 2 * v + 2 * t * (1 - t) * b[i] + t * t * c[i]);
const backwards = (path) => (t) => path(1 - t);

const BIG = 0.92;
const LITTLE = 0.62;
/**
 * What the spider does when a web is finished, as stages that follow one another. Each lasts `d` pulses. When the
 * web of kilopulses is finished too, that is rolled up and carried on in its turn, and so on.
 */
const journey = (kilo, mega) => {
  const stages = [];
  let time = 0;
  const add = (name, d, path, more = {}) => {
    stages.push({ name, from: time, d, path, scale: [LITTLE, LITTLE], carry: false, ...more });
    time += d;
  };
  const rollIn = (place) => (t) => at(place.hub * (1 - 0.95 * smooth(t)), ROLL * smooth(t)).map((v, i) => v + (i ? place.y : place.x));
  const [toKilo, toMega] = [curve(ROAD.short), curve(ROAD.long)];
  const [a, b, c, d] = [ROAD.short[0], ROAD.short[2], ROAD.long[0], ROAD.long[2]];
  const big = { scale: [BIG, BIG] };
  const carry = { carry: true };

  add("roll pulses", 2.2, rollIn(MAIN), big);
  add("leave", 1.4, line(rollIn(MAIN)(1), a), { ...big, ...carry });
  add("cross", 0.7, toKilo, { scale: [BIG, LITTLE], ...carry });
  const kiloKnot = placed(KILO, kilo || GROUP);
  add("arrive", 0.8, line(b, kiloKnot), carry);
  add("tie kilo", 0.8, () => kiloKnot, carry);
  if (kilo === 0) {
    add("roll kilo", 1.8, rollIn(KILO));
    add("leave", 0.6, line(rollIn(KILO)(1), c), carry);
    add("cross", 2.6, toMega, carry);
    const megaKnot = placed(MEGA, mega || GROUP);
    add("arrive", 0.8, line(d, megaKnot), carry);
    add("tie mega", 0.8, () => megaKnot, carry);
    let from = megaKnot;
    if (mega === 0) {
      // Nothing holds gigapulses but the figure, so this web is simply gone.
      add("roll mega", 1.8, rollIn(MEGA));
      from = rollIn(MEGA)(1);
    }
    add("return", 0.7, line(from, d));
    add("return", 2.4, backwards(toMega));
    add("return", 0.8, line(c, b));
  } else {
    add("return", 0.7, line(kiloKnot, b));
  }
  add("return", 0.7, backwards(toKilo), { scale: [LITTLE, BIG] });
  add("return", 1.9, line(a, placed(MAIN, 0)), big);
  const end = (name) => {
    const stage = stages.find((s) => s.name === name);
    return stage ? stage.from + stage.d : Number.POSITIVE_INFINITY;
  };
  return { stages, length: time, end };
};

/**
 * One sheet of the drawing, laid over the last. A browser paints each by itself, so what moves on one does not make
 * it paint the others again. `box` is the sheet's place in the picture: left, top, width and height.
 */
const sheet = (holder, [x, y, w, h], view, content, style = "") => {
  holder.insertAdjacentHTML(
    "beforeend",
    `<svg viewBox="${view.join(" ")}" aria-hidden="true" style="position:absolute;left:${(x + 500) / 10}%;top:${(y + 500) / 10}%;width:${w / 10}%;height:${h / 10}%;overflow:hidden;will-change:transform;${style}">${content}</svg>`,
  );
  return holder.lastElementChild;
};
/** The side of the spider's own sheet. */
const REACH = 150;

/** Draws the face in an empty square element, which must be positioned. */
export const web = (holder) => {
  const mesh = meshOf(MAIN.r + 20, 50);
  const meshLines = mesh.links.map(([a, b]) => `M${a.join(" ")}L${b.join(" ")}`).join("");
  const moorings = [30, 120, 210, 300].map((a) => at(276, a));

  const pane = [MAIN.x - MAIN.r, MAIN.y - MAIN.r, MAIN.r * 2, MAIN.r * 2];
  const paneView = [-MAIN.r, -MAIN.r, MAIN.r * 2, MAIN.r * 2];
  const scenery =
    `<defs>` +
    grad("wWall", [[0, "#e4e5ea"], [0.45, "#f4f2ee"], [1, "#e9e6e1"]]) +
    grad("wFloor", [[0, "#cfd1d8"], [1, "#ebe9e6"]]) +
    grad("wReveal", [[0, "#b9bfcc"], [0.5, "#dcdee4"], [1, "#ffffff"]]) +
    grad("wCut", [[0, "#39445a"], [1, "#5a6780"]]) +
    radial("wSky", [[0, "#fbfaf6"], [0.55, "#e9eef4"], [1, "#cfdae8"]], `cx=".5" cy=".62" r=".7"`) +
    radial("wBrass", [[0, "#fff6d8"], [0.35, "#e2b45c"], [0.8, "#a26f27"], [1, "#6d4715"]], `cx=".34" cy=".28" r=".85"`) +
    radial("wDew", [[0, "#ffffff"], [0.45, "#cfe6f4"], [1, "#4d86ad"]], `cx=".4" cy=".34" r=".75"`) +
    radial("wPool", [[0, "#fff", 1], [0.8, "#fff", 0.85], [1, "#fff", 0]]) +
    // Beacons as they look a little out of focus.
    radial("wHalo", [[0, "#fff", 0.55], [0.76, "#fff", 0.52], [0.88, "#fff", 0.25], [1, "#fff", 0]]) +
    radial("wBeacon", [[0, "#7f93b5", 0.72], [0.4, "#7f93b5", 0.62], [0.7, "#7f93b5", 0.25], [1, "#7f93b5", 0]]) +
    `<filter id="wSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1"/></filter>` +
    `<filter id="wShade" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="3" dy="5" stdDeviation="3" flood-color="#2c3550" flood-opacity=".35"/></filter>` +
    `<clipPath id="wPane">${circle(MAIN.r, "#000")}</clipPath><clipPath id="wSmallPane">${circle(SMALL.r, "#000")}</clipPath>` +
    `</defs>` +
    // The room.
    `<rect x="-500" y="-500" width="1000" height="${FLOOR + 500}" fill="url(#wWall)"/>` +
    `<rect x="-500" y="${FLOOR}" width="1000" height="${500 - FLOOR}" fill="url(#wFloor)"/>` +
    masonry() +
    `<path d="M-500 ${FLOOR}H500" stroke="#aeb4c0" stroke-width="2"/><path d="M-500 ${FLOOR - 9}H500" stroke="#fff" stroke-width="2"/>` +
    // The light that the windows let in, with the web's own shadow in it.
    [["poolPulses", MAIN], ["poolKilo", KILO], ["poolMega", MEGA]]
      .map(([name, { x, r }]) =>
        `<g transform="matrix(.84 0 .16 .17 ${x * 0.99 + 8} 442)">${circle(r, "url(#wPool)", `opacity=".95"`)}<g opacity=".55">${mainSpokes(r, r > 200 ? 20 : 8, 4)}<g data-p="${name}" fill="none"></g></g></g>`,
      )
      .join("") +
    // The windows. The mesh outside is the network, and has no centre.
    windowIn(
      MAIN,
      20,
      `<g clip-path="url(#wPane)"><g filter="url(#wSoft)"><path d="${meshLines}" stroke="#7f93b5" stroke-width="1.3" opacity=".34"/></g></g>`,
    ) +
    [["kilo", KILO], ["mega", MEGA]]
      .map(([name, place]) =>
        windowIn(
          place,
          13,
          `<g clip-path="url(#wSmallPane)"><g filter="url(#wSoft)" transform="translate(${-place.x / 4} 60)"><path d="${meshLines}" stroke="#7f93b5" stroke-width="1.2" opacity=".26"/></g></g>` +
            mainSpokes(SMALL.r, 8, 1.1) + rigging(SMALL.rim, SMALL.hub, 4) + ring(9, 7.6, "#53647f", `opacity=".6"`) +
            `<g data-p="${name}" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>` +
            // The newest knot, which is the one being counted now.
            `<g data-p="${name}Bead">${circle(3.4, "url(#wBrass)", `stroke="#4d3310" stroke-width=".8"`)}</g>` +
            // Dew at every dawn: a cycle is 72 kilopulses, half a turn, so it settles only on the upright spoke.
            // The newest drop lies over the brass knot.
            (place === KILO ? `<g data-p="dew">${range(GROUP / CYCLE, (i) => circle(2.7, "url(#wDew)", `stroke="#2f6790" stroke-width=".7" display="none"`, knotAt(i * CYCLE, KILO.rim, KILO.hub))).join("")}</g>` : ""),
        ),
      )
      .join("") +
    road() +
    // The time, cut into the wall.
    `<g class="cut" text-anchor="middle"><g data-p="figures"></g></g>`;

  holder.innerHTML = "";
  holder.setAttribute("role", "img");
  sheet(holder, [-500, -500, 1000, 1000], [-500, -500, 1000, 1000], scenery);
  sheet(
    holder,
    pane,
    paneView,
    `<g data-p="ripple" stroke-linecap="round">${mesh.links.map(([a, b]) => `<path d="M${a.join(" ")}L${b.join(" ")}" stroke-width="2.8" display="none"/>`).join("")}</g>`,
    "border-radius:50%",
  );
  sheet(
    holder,
    pane,
    paneView,
    mesh.nodes.map((q) => circle(10.5, "url(#wHalo)", "", q) + circle(4, "url(#wBeacon)", "", q)).join("") +
      moorings.map((q) => circle(12, "#fff", `opacity=".6"`, q) + circle(6.5, "#fff", `stroke="#8ea2c4" stroke-width="1"`, q) + circle(3, "#4459b4", "", q)).join("") +
      mainSpokes(MAIN.r, 20, 1.6) +
      rigging(MAIN.rim, MAIN.hub, 1) +
      ring(21, 18.5, "#53647f", `opacity=".6"`) +
      `<g data-p="pulses" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>` +
      `<path data-p="loose" fill="none" stroke-width="1.15" stroke-linecap="round"/><circle data-p="tied" fill="none" stroke-width="1.4" display="none"/>`,
    "border-radius:50%",
  );
  // The spider's sheet is small, and is moved whole.
  const walker = sheet(
    holder,
    [-REACH / 2, -REACH / 2, REACH, REACH],
    [-REACH / 2, -REACH / 2, REACH, REACH],
    `<g filter="url(#wShade)"><g data-p="spider">${spider()}</g></g>`,
  );

  const p = parts(holder);
  const legs = [...p.spider.querySelectorAll(".leg")];
  const ripples = [...p.ripple.children].map((node, i) => {
    const [a, b] = mesh.links[i];
    return { node, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, lit: false };
  });
  const drops = [...p.dew.children];
  const webs = {
    pulses: [new Spun(p.pulses, MAIN, { width: 1.15, beads: 3.7 }), new Spun(p.poolPulses, MAIN, { width: 2.4, plain: true })],
    kilo: [new Spun(p.kilo, KILO, { width: 1.5 }), new Spun(p.poolKilo, KILO, { width: 2, plain: true })],
    mega: [new Spun(p.mega, MEGA, { width: 1.5 }), new Spun(p.poolMega, MEGA, { width: 2, plain: true })],
  };
  const hang = (name, knots, roll = 0) => {
    for (const each of webs[name]) {
      each.show(knots);
      each.roll(roll);
    }
  };

  /** The time that was last drawn, in pulses since the epoch. */
  let last = null;
  /** How far the spider has spun, in knots. It is behind the time after a journey or a sleep. */
  let spun = 0;
  let behind = false;
  let trip = null;
  let tripFrom = 0;
  let spot = [0, 0];
  let heading = 0;
  let walked = 0;

  /** A wave for each knot crosses the mesh from a new quarter, and reaches the spider as that knot is tied. */
  const drawRipple = (pulse, part, alive) => {
    const waves = [[pulse + 1, part - 1], [pulse, part]].map(([knot, since]) => {
      const from = at(1, knot * 137.5);
      const [x, y] = knotAt(knot % GROUP, MAIN.rim, MAIN.hub);
      const goal = x * from[0] + y * from[1];
      return { from, front: goal - (320 - goal) * since, strength: since < 0 ? 1 : clamp(1 - since / 0.7, 0, 1) };
    });
    for (const ripple of ripples) {
      let best = 0;
      let colour = "";
      for (const { from, front, strength } of alive ? waves : []) {
        const gap = ripple.x * from[0] + ripple.y * from[1] - front;
        const light = 0.55 * strength * Math.exp(-((gap / 46) ** 2));
        if (light > best) {
          best = light;
          colour = SPECTRUM[clamp(Math.round(5.5 + gap / 14), 0, 11)];
        }
      }
      const lit = best > 0.03;
      if (lit) {
        ripple.node.setAttribute("stroke", colour);
        ripple.node.setAttribute("opacity", n1(best));
      }
      if (lit !== ripple.lit) show(ripple.node, lit);
      ripple.lit = lit;
    }
  };

  const drawFigures = (groups) => {
    const key = groups.map(([figures]) => figures).join(".");
    if (p.figures.dataset.key === key) return;
    p.figures.dataset.key = key;
    const width = 237;
    p.figures.innerHTML = groups
      .map(([figures, unit], i) => {
        const x = (i - 1.5) * width;
        // Each figure has a place of its own, so that none moves when its neighbour changes.
        const places = (dx) => [...figures].map((_, k) => n1(x + dx + (k - (figures.length - 1) / 2) * 47)).join(" ");
        const cut = (fill, dx, dy) => `<text x="${places(dx)}" y="${333 + dy}" class="figures" font-size="79" fill="${fill}">${figures}</text>`;
        return (
          cut("#fff", 1.6, 2) + cut("#1f283b", -0.8, -1) + cut("url(#wCut)", 0, 0) +
          (i ? circle(5, "#4c5870", "", [x - width / 2, 328]) : "") +
          `<text x="${x}" y="364" class="unit" font-size="19" fill="#4c5870">${unit}</text>`
        );
      })
      .join("");
  };

  /**
   * Draws a time. `weavetime` is its four groups, and `part` how much of the next pulse has passed. When `alive` is
   * false, nothing moves within a pulse and every web is simply as it should be.
   */
  return ({ weavetime: [giga, mega, kilo, pulse], part = 0 }, alive = false) => {
    const now = ((giga * GROUP + mega) * GROUP + kilo) * GROUP + pulse + part;
    const passed = last === null ? 0 : now - last;
    // However long the page slept, the spider has only this frame to walk in.
    const seconds = passed > 4 ? 1 / 60 : passed * SECONDS_PER_PULSE;
    const sameWeb = last !== null && Math.floor(now / GROUP) === Math.floor(last / GROUP);
    const jumped = !alive || last === null || passed < 0;
    if (jumped) {
      trip = null;
      behind = false;
    } else if (passed > 4) {
      // The page has been asleep, or the clock was put forward. The spider hurries to catch up.
      if (trip || !sameWeb) spun = 0;
      trip = null;
      behind = true;
    } else if (!sameWeb) {
      trip = journey(kilo, mega);
      tripFrom = now - pulse - part;
    }
    last = now;

    let hung = [0, kilo, mega];
    let rolls = [0, 0, 0];
    let scale = BIG;
    let carried = 0;
    let target = null;
    const since = now - tripFrom;
    if (trip && since >= trip.length) {
      trip = null;
      behind = true;
      spun = 0;
    }
    const before = spot;
    if (trip) {
      const stage = trip.stages.findLast((s) => s.from <= since);
      const t = (since - stage.from) / stage.d;
      const rolling = (name) => (stage.name === `roll ${name}` ? smooth(t) : 0);
      /** A web that the spider has yet to reach is one knot short, and a finished one hangs until it is rolled up. */
      const count = (knots, tied, rolled) => (since < tied ? (knots || GROUP) - 1 : knots || (since < rolled ? GROUP : 0));
      hung = [
        since < trip.end("roll pulses") ? GROUP : 0,
        count(kilo, trip.end("tie kilo") - 0.4, trip.end("roll kilo")),
        kilo ? mega : count(mega, trip.end("tie mega") - 0.4, trip.end("roll mega")),
      ];
      rolls = [rolling("pulses"), rolling("kilo"), rolling("mega")];
      scale = stage.scale[0] + (stage.scale[1] - stage.scale[0]) * t;
      carried = stage.carry ? (stage.name.startsWith("tie") ? 1 - smooth(t * 2) : 1) : 0;
      spot = stage.path(t);
      spun = 0;
    } else {
      const goal = pulse + (alive ? step(part) : 0);
      if (behind) {
        spun = Math.min(goal, spun + clamp((goal - spun) * 1.6, 14, 420) * seconds);
        behind = goal - spun > 1e-6;
      }
      if (!behind) spun = goal;
      hung[0] = Math.floor(spun + 1e-9);
      spot = placed(MAIN, spun);
      if (!behind || spun > 0) target = spun * 2.5 + 90;
    }

    hang("pulses", hung[0], rolls[0]);
    hang("kilo", hung[1], rolls[1]);
    hang("mega", hung[2], rolls[2]);
    for (const [name, place, knots, roll] of [["kiloBead", KILO, hung[1], rolls[1]], ["megaBead", MEGA, hung[2], rolls[2]]]) {
      p[name].setAttribute("transform", `translate(${knotAt(knots, place.rim, place.hub).join(" ")})`);
      show(p[name], !roll);
    }
    // A new drop takes a while to form.
    const forming = alive ? smooth((pulse + part - 6) / 14) : 1;
    drops.forEach((drop, i) => {
      show(drop, i * CYCLE <= hung[1] && !rolls[1]);
      put(drop, String(n1(2.7 * (i * CYCLE === kilo ? forming : 1))), "r");
    });

    // The thread that is not tied yet, and a glint from the knot that has just been.
    const knot = knotAt(hung[0], MAIN.rim, MAIN.hub);
    const loose = !trip && spun > hung[0];
    show(p.loose, loose);
    if (loose) {
      p.loose.setAttribute("d", `M${knot.join(" ")}L${n1(spot[0] - MAIN.x)} ${n1(spot[1] - MAIN.y)}`);
      p.loose.setAttribute("stroke", colourAt(hung[0]));
    }
    const glint = alive && !trip && !behind && part < 0.45;
    show(p.tied, glint);
    if (glint) {
      const t = part / 0.45;
      for (const [name, value] of Object.entries({ cx: knot[0], cy: knot[1], r: n1(3 + 11 * t), stroke: colourAt(pulse), opacity: n1(0.8 * (1 - t)) })) p.tied.setAttribute(name, value);
    }

    // The spider faces the way it is going.
    const moved = [spot[0] - before[0], spot[1] - before[1]];
    const distance = Math.hypot(...moved);
    if (target === null && distance > 0.05) target = (Math.atan2(moved[0], -moved[1]) * 180) / Math.PI;
    if (jumped && target !== null) heading = target;
    else if (target !== null) heading += ((((target - heading) % 360) + 540) % 360 - 180) * (1 - Math.exp(-seconds / 0.09));
    if (jumped) walked = 0;
    else walked = (walked + distance / (34 * scale)) % 1;
    if (trip || behind) walk(legs, walked, distance > 0.05 ? 24 : 0);
    else {
      const reach = Math.hypot(...placed(MAIN, pulse + 1).map((v, i) => v - placed(MAIN, pulse)[i]));
      walk(legs, step(alive ? part : 0), Math.min(24, (reach / 58) * 57.3));
    }
    // The spider's middle, not its spinneret, is the middle of its sheet.
    const [cx, cy] = at(26 * scale, heading);
    walker.style.transform = `translate(${n1(((spot[0] + cx) / REACH) * 100)}%, ${n1(((spot[1] + cy) / REACH) * 100)}%)`;
    p.spider.setAttribute("transform", `translate(${n1(-cx)} ${n1(-cy)}) rotate(${n1(heading)}) scale(${n1(scale)})`);
    show(p.ball, carried > 0);
    if (carried) p.ball.setAttribute("transform", `translate(0 ${n1(9 * carried)}) scale(${n1(carried)})`);

    drawRipple(pulse, part, alive);
    const pad = (n) => String(n).padStart(4, "0");
    drawFigures([[String(giga), "gigapulses"], [pad(mega), "megapulses"], [pad(kilo), "kilopulses"], [pad(pulse), "pulses"]]);
    put(holder, `A weavetime clock showing ${giga} gigapulses, ${mega} megapulses and ${kilo} kilopulses`, "aria-label");
    return alive;
  };
};
