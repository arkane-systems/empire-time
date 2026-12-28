// The web: a weavetime clock. A weavespider reads the pulse from the mesh outside
// and ties one knot for each, on a web of glass hung across a window in a pale room.
//
// Every web holds 1,728 knots: 12 turns, each of 12 scallops, each of 12 knots. It is
// spun from the rim inwards, clockwise from the top. The great window counts pulses,
// the right-hand one kilopulses and the left-hand one megapulses.
import { at, circle, grad, mix, n1, parts, put, radial, range, ring, spokes } from "./kit.js";

const GROUP = 1728;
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

/** The thread as far as the last knot, one piece to each scallop so that its colour can change. */
const thread = (knots, rim, hub, width, beads) => {
  const pieces = [];
  for (let from = 0; from < knots; from += 12) {
    const to = Math.min(knots, from + 12);
    const points = range(to - from + 1, (i) => knotAt(from + i, rim, hub).join(" "));
    const line = `M${points.join("L")}`;
    const colour = colourAt(from);
    pieces.push(
      `<path d="${line}" stroke="${colour}" stroke-width="${width * 2.6}" opacity=".2"/>` +
        `<path d="${line}" stroke="${colour}" stroke-width="${width}" opacity=".92"/>` +
        (beads ? `<path d="${points.map((p) => `M${p}h.01`).join("")}" stroke="${colour}" stroke-width="${beads}" opacity=".85"/>` : ""),
    );
  }
  const all = range(knots + 1, (i) => knotAt(i, rim, hub).join(" "));
  const shine = beads
    ? `<path d="${all.map((p) => `M${p}h.01`).join("")}" stroke="#fff" stroke-width="${beads * 0.42}" transform="translate(-.7 -.8)" opacity=".95"/>`
    : `<path d="M${all.join("L")}" stroke="#fff" stroke-width="${width * 0.35}" transform="translate(-.4 -.5)" opacity=".8"/>`;
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${pieces.join("")}${shine}</g>`;
};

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
/** The weavespider, facing up, with its spinneret at the origin. */
const spider = () => {
  const legs = LEGS.flatMap((points) => [leg(points, -1), leg(points, 1)]);
  const d = (pick) => legs.flatMap(({ lines }) => pick(lines)).map((line) => `M${line.map((p) => p.map(n1).join(" ")).join("L")}`).join("");
  const long = d((lines) => lines.slice(0, 1));
  const fine = d((lines) => lines.slice(1));
  return (
    `<g stroke-linecap="round" stroke-linejoin="round" fill="none">` +
    `<path d="${fine}" stroke="#6b4a19" stroke-width="1"/>` +
    `<path d="${long}" stroke="#4d3310" stroke-width="4"/><path d="${long}" stroke="#c8943f" stroke-width="2.5"/><path d="${long}" stroke="#fff0c4" stroke-width=".8" transform="translate(-.5 -.6)"/></g>` +
    legs.flatMap(({ joints }) => joints).map((p) => circle(2.3, "url(#wBrass)", `stroke="#4d3310" stroke-width=".7"`, p.map(n1))).join("") +
    `<path d="M-3.5 -1L0 3L3.5 -1Z" fill="#8a5f22" stroke="#4d3310" stroke-width=".8"/>` +
    `<ellipse cx="0" cy="-15" rx="13" ry="16.5" fill="url(#wBrass)" stroke="#4d3310" stroke-width="1.2"/>` +
    `<ellipse cx="0" cy="-37.5" rx="8" ry="8.5" fill="url(#wBrass)" stroke="#4d3310" stroke-width="1.2"/>` +
    `<path d="M-3.4 -45.5L-2.4 -50M3.4 -45.5L2.4 -50" stroke="#4d3310" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M-2.6 -42.6h.01M2.6 -42.6h.01" stroke="#2a1b08" stroke-width="2.6" stroke-linecap="round"/>` +
    // The hourglass, engraved and enamelled: this one keeps the time.
    `<path d="M-5.6 -23.5H5.6L.9 -15L5.6 -6.5H-5.6L-.9 -15Z" fill="#b3122b" stroke="#fbe3a6" stroke-width="1" stroke-linejoin="round"/>`
  );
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

/** The threads by which a finished web is carried from one window to the next. */
const road = () => {
  const edge = (place, a, r = place.r + 13) => at(r, a).map((v, i) => n1(v + (i ? place.y : place.x)));
  const [a, b, c, d] = [edge(MAIN, 142, MAIN.r + 20), edge(KILO, 292), edge(KILO, 236), edge(MEGA, 124)];
  const line = `M${a}Q${(a[0] + b[0]) / 2 - 8} ${b[1] + 22} ${b}M${c}Q0 ${c[1] + 62} ${d}`;
  return (
    `<g fill="none"><path d="${line}" stroke="#2c3550" stroke-width="2.4" opacity=".16" transform="translate(4 7)" filter="url(#wSoft)"/>` +
    `<path d="${line}" stroke="#7485a3" stroke-width="1.7"/><path d="${line}" stroke="#fff" stroke-width=".8" transform="translate(-.4 -.6)"/></g>` +
    [a, b, c, d].map((p) => circle(3.4, "#fff", `stroke="#7485a3" stroke-width="1.4"`, p)).join("")
  );
};

export const web = (svg) => {
  const mesh = meshOf(MAIN.r + 20, 50);
  const meshLines = mesh.links.map(([a, b]) => `M${a.join(" ")}L${b.join(" ")}`).join("");
  const moorings = [30, 120, 210, 300].map((a) => at(276, a));

  svg.innerHTML =
    `<defs>` +
    grad("wWall", [[0, "#e4e5ea"], [0.45, "#f4f2ee"], [1, "#e9e6e1"]]) +
    grad("wFloor", [[0, "#cfd1d8"], [1, "#ebe9e6"]]) +
    grad("wReveal", [[0, "#b9bfcc"], [0.5, "#dcdee4"], [1, "#ffffff"]]) +
    grad("wCut", [[0, "#39445a"], [1, "#5a6780"]]) +
    radial("wSky", [[0, "#fbfaf6"], [0.55, "#e9eef4"], [1, "#cfdae8"]], `cx=".5" cy=".62" r=".7"`) +
    radial("wBrass", [[0, "#fff6d8"], [0.35, "#e2b45c"], [0.8, "#a26f27"], [1, "#6d4715"]], `cx=".34" cy=".28" r=".85"`) +
    radial("wDew", [[0, "#ffffff"], [0.45, "#cfe6f4"], [1, "#4d86ad"]], `cx=".4" cy=".34" r=".75"`) +
    radial("wPool", [[0, "#fff", 1], [0.8, "#fff", 0.85], [1, "#fff", 0]]) +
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
    `<g data-p="pools"></g>` +
    // The windows. The mesh outside is the network, and has no centre.
    windowIn(
      MAIN,
      20,
      `<g clip-path="url(#wPane)"><g filter="url(#wSoft)"><path d="${meshLines}" stroke="#7f93b5" stroke-width="1.3" opacity=".34"/><g data-p="ripple"></g>` +
        mesh.nodes.map((p) => circle(9, "#fff", `opacity=".55"`, p) + circle(2.6, "#7f93b5", `opacity=".75"`, p)).join("") +
        `</g></g>` +
        moorings.map((p) => circle(12, "#fff", `opacity=".6"`, p) + circle(6.5, "#fff", `stroke="#8ea2c4" stroke-width="1"`, p) + circle(3, "#4459b4", "", p)).join("") +
        mainSpokes(MAIN.r, 20, 1.6) +
        rigging(MAIN.rim, MAIN.hub, 1) +
        ring(21, 18.5, "#53647f", `opacity=".6"`) +
        `<g data-p="pulses"></g><g data-p="spider" filter="url(#wShade)">${spider()}</g>`,
    ) +
    [["kilo", KILO], ["mega", MEGA]]
      .map(([name, place]) =>
        windowIn(
          place,
          13,
          `<g clip-path="url(#wSmallPane)"><g filter="url(#wSoft)" transform="translate(${-place.x / 4} 60)"><path d="${meshLines}" stroke="#7f93b5" stroke-width="1.2" opacity=".26"/></g></g>` +
            mainSpokes(SMALL.r, 8, 1.1) + rigging(SMALL.rim, SMALL.hub, 4) + ring(9, 7.6, "#53647f", `opacity=".6"`) +
            `<g data-p="${name}"></g>`,
        ),
      )
      .join("") +
    road() +
    // The time, cut into the wall.
    `<g class="cut" text-anchor="middle"><g data-p="figures"></g></g>`;

  const p = parts(svg);
  const drawn = { pulses: -1, kilo: -1, mega: -1 };
  const spun = { pulses: "", kilo: "", mega: "" };
  /** The newest knot, which is the one being counted now. */
  const newest = (knot, rim, hub) => circle(3.4, "url(#wBrass)", `stroke="#4d3310" stroke-width=".8"`, knotAt(knot, rim, hub));

  return (state) => {
    const [giga, mega, kilo, pulse] = state.weavetime;
    const newKilo = kilo !== drawn.kilo;
    const newMega = mega !== drawn.mega;
    if (newKilo) spun.kilo = thread(kilo, KILO.rim, KILO.hub, 1.5, 0);
    if (newMega) spun.mega = thread(mega, MEGA.rim, MEGA.hub, 1.5, 0);
    if (pulse !== drawn.pulses || newKilo || newMega) {
      spun.pulses = thread(pulse, MAIN.rim, MAIN.hub, 1.15, 3.7);
      p.pulses.innerHTML = spun.pulses;
      const [x, y] = knotAt(pulse, MAIN.rim, MAIN.hub);
      p.spider.setAttribute("transform", `translate(${x} ${y}) rotate(${n1(pulse * 2.5 + 90)}) scale(.92)`);
      // The ripple comes in from a new quarter each pulse, since the mesh has no centre.
      const from = at(1, pulse * 137.5);
      const lit = mesh.links
        .map(([a, b]) => [a, b, ((a[0] + b[0]) * from[0] + (a[1] + b[1]) * from[1]) / 2 + 40])
        .filter(([, , d]) => Math.abs(d) < 75);
      p.ripple.innerHTML = lit
        .map(([a, b, d]) => `<path d="M${a.join(" ")}L${b.join(" ")}" stroke="${colourAt(((d + 75) / 150) * GROUP)}" stroke-width="2.2" opacity="${n1(0.5 * (1 - (d / 75) ** 2))}"/>`)
        .join("");
      const pool = ({ x: px, r }, inside, k) =>
        `<g transform="matrix(${k} 0 .16 .17 ${px * 0.99 + 8} 442)">${circle(r, "url(#wPool)", `opacity=".95"`)}<g opacity=".55">${inside}</g></g>`;
      p.pools.innerHTML = pool(MAIN, mainSpokes(MAIN.r, 20, 4) + spun.pulses, 0.84) + pool(KILO, mainSpokes(SMALL.r, 8, 4) + spun.kilo, 0.84) + pool(MEGA, mainSpokes(SMALL.r, 8, 4) + spun.mega, 0.84);
      drawn.pulses = pulse;
    }
    if (newKilo) {
      // Dew at every dawn: a cycle is 72 kilopulses, half a turn, so it settles only on the upright spoke.
      const dew = range(Math.floor(kilo / CYCLE) + 1, (i) => circle(2.7, "url(#wDew)", `stroke="#2f6790" stroke-width=".7"`, knotAt(i * CYCLE, KILO.rim, KILO.hub)));
      p.kilo.innerHTML = spun.kilo + dew.join("") + newest(kilo, KILO.rim, KILO.hub);
      drawn.kilo = kilo;
    }
    if (newMega) {
      p.mega.innerHTML = spun.mega + newest(mega, MEGA.rim, MEGA.hub);
      drawn.mega = mega;
    }
    const pad = (n) => String(n).padStart(4, "0");
    const groups = [[String(giga), "gigapulses"], [pad(mega), "megapulses"], [pad(kilo), "kilopulses"], [pad(pulse), "pulses"]];
    const width = 237;
    const key = groups.map(([figures]) => figures).join(".");
    if (p.figures.dataset.key !== key) {
      p.figures.dataset.key = key;
      p.figures.innerHTML = groups
        .map(([figures, unit], i) => {
          const x = (i - 1.5) * width;
          // Each figure has a place of its own, so that none moves when its neighbour changes.
          const places = (dx) => [...figures].map((_, k) => n1(x + dx + (k - (figures.length - 1) / 2) * 47)).join(" ");
          const line = (fill, dx, dy) => `<text x="${places(dx)}" y="${333 + dy}" class="figures" font-size="79" fill="${fill}">${figures}</text>`;
          return (
            line("#fff", 1.6, 2) + line("#1f283b", -0.8, -1) + line("url(#wCut)", 0, 0) +
            (i ? circle(5, "#4c5870", "", [x - width / 2, 328]) : "") +
            `<text x="${x}" y="364" class="unit" font-size="19" fill="#4c5870">${unit}</text>`
          );
        })
        .join("");
    }
    put(svg, `The web: a weavetime clock showing ${key}`, "aria-label");
    return false;
  };
};
