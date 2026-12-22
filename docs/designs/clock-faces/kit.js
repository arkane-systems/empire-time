// Drawing helpers shared by the three faces.
//
// Angles are in degrees, clockwise from the top. Each face draws its metalwork
// once, as SVG text, and afterwards only turns or relabels the parts that move.

export const TAU = Math.PI * 2;
export const n1 = (x) => Math.round(x * 100) / 100;
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** A point at radius r and angle a. */
export const at = (r, a) => [n1(r * Math.sin((a * Math.PI) / 180)), n1(-r * Math.cos((a * Math.PI) / 180))];
const pt = (r, a) => at(r, a).join(" ");

/** The outline of a whole ring, to be filled with the evenodd rule. */
export const ringPath = (r1, r0) =>
  [r1, r0].map((r) => (r > 0 ? `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z` : "")).join("");
export const ring = (r1, r0, fill, more = "") =>
  `<path d="${ringPath(r1, r0)}" fill-rule="evenodd" fill="${fill}" ${more}/>`;
export const circle = (r, fill, more = "", [x, y] = [0, 0]) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;

/** Part of a ring, from angle a to angle b. */
export const sector = (r1, r0, a, b) => {
  const big = b - a > 180 ? 1 : 0;
  return `M${pt(r1, a)}A${r1} ${r1} 0 ${big} 1 ${pt(r1, b)}L${pt(r0, b)}${r0 ? `A${r0} ${r0} 0 ${big} 0 ${pt(r0, a)}` : ""}Z`;
};

/** Radial lines at the given angles, as one path. */
export const spokes = (r1, r0, angles) => angles.map((a) => `M${pt(r0, a)}L${pt(r1, a)}`).join("");
export const divisions = (n, skip = () => false) =>
  range(n, (i) => i)
    .filter((i) => !skip(i))
    .map((i) => (i * 360) / n);

let serial = 0;
/**
 * Text along a circle, centred on angle a. `flip` sets it the right way up at
 * the foot of the dial.
 */
export const arcText = (text, r, a, size, { flip = false, cls = "", more = "", span = 60 } = {}) => {
  const id = `t${++serial}`;
  const rr = flip ? r + size * 0.35 : r - size * 0.35;
  const [from, to] = flip ? [a + span, a - span] : [a - span, a + span];
  return (
    `<path id="${id}" fill="none" d="M${pt(rr, from)}A${rr} ${rr} 0 0 ${flip ? 0 : 1} ${pt(rr, to)}"/>` +
    `<text class="${cls}" font-size="${size}" text-anchor="middle" ${more}><textPath href="#${id}" startOffset="50%">${text}</textPath></text>`
  );
};
export const text = (s, x, y, size, cls = "", more = "") =>
  `<text class="${cls}" x="${x}" y="${n1(y + size * 0.35)}" font-size="${size}" text-anchor="middle" ${more}>${s}</text>`;

/**
 * A whiplash line: a stroke along cubic Bézier curves that swells and tapers.
 * `points` is start, then control, control, end for each curve.
 */
export const whip = (points, width, { from = 0.12, to = 0.05, peak = 0.35 } = {}) => {
  const left = [];
  const right = [];
  const curves = (points.length - 1) / 3;
  const steps = 22 * curves;
  for (let i = 0; i <= steps; i++) {
    const s = Math.min(curves - 1, Math.floor(i / 22));
    const t = i / 22 - s;
    const [a, b, c, d] = points.slice(s * 3, s * 3 + 4);
    const u = 1 - t;
    const p = [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
    const v = [0, 1].map((k) => 3 * u * u * (b[k] - a[k]) + 6 * u * t * (c[k] - b[k]) + 3 * t * t * (d[k] - c[k]));
    const len = Math.hypot(...v) || 1;
    const q = i / steps;
    const swell = q < peak ? from + (1 - from) * Math.sin(((q / peak) * Math.PI) / 2) : to + (1 - to) * Math.cos((((q - peak) / (1 - peak)) * Math.PI) / 2);
    const w = (width * swell) / 2;
    left.push([n1(p[0] - (v[1] / len) * w), n1(p[1] + (v[0] / len) * w)]);
    right.unshift([n1(p[0] + (v[1] / len) * w), n1(p[1] - (v[0] / len) * w)]);
  }
  return `M${[...left, ...right].map((p) => p.join(" ")).join("L")}Z`;
};

/** Polished metal: light running round a turned plate. Returns an image URL. */
export const metal = (dark, mid, light, { turns = 2, offset = 0.06, grain = 0.05, shine = "#fff", size = 700 } = {}) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  const g = c.createConicGradient(0, size / 2, size / 2);
  const wave = [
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
  for (let k = 0; k < turns; k++) {
    for (const [t, colour] of wave) {
      g.addColorStop(clamp((k + t) / turns, 0, 1), colour);
    }
  }
  c.save();
  c.translate(size / 2, size / 2);
  c.rotate(offset * TAU);
  c.translate(-size / 2, -size / 2);
  c.fillStyle = g;
  c.fillRect(-size, -size, size * 3, size * 3);
  c.restore();
  // The fine circles left by the lathe.
  let seed = 7;
  for (let r = 1; r < size * 0.71; r += 1.5) {
    seed = (seed * 16807) % 2147483647;
    c.strokeStyle = `rgba(${seed % 2 ? "0,0,0" : "255,255,255"},${((seed % 100) / 100) * grain})`;
    c.beginPath();
    c.arc(size / 2, size / 2, r, 0, TAU);
    c.stroke();
  }
  return canvas.toDataURL("image/jpeg", 0.92);
};
export const plate = (id, url) =>
  `<pattern id="${id}" patternUnits="userSpaceOnUse" x="-500" y="-500" width="1000" height="1000"><image href="${url}" width="1000" height="1000"/></pattern>`;
export const grad = (id, stops, [x1, y1, x2, y2] = [0, 0, 0, 1], units = "") =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${units}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
export const radial = (id, stops, more = "") =>
  `<radialGradient id="${id}" ${more}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;

/** The lit part of the moon, for a disc of radius r. 0 is new and 0.5 full. */
export const moonPath = (phase, r) => {
  const c = Math.cos(phase * TAU);
  const waxing = phase < 0.5;
  const x = n1(Math.abs(c) * r);
  const inner = waxing ? (c > 0 ? 0 : 1) : c > 0 ? 1 : 0;
  return `M0 ${-r}A${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}A${x} ${r} 0 0 ${inner} 0 ${-r}Z`;
};

const hex = (c) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const [x, y] = [hex(a), hex(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v + (y[i] - v) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
};
/** A colour read from rows of [position, colour, colour, ...]. */
export const blend = (table, t, column) => {
  const i = table.findIndex((row, k) => k > 0 && t <= row[0]);
  const [a, b] = [table[i - 1], table[i]];
  return mix(a[column], b[column], (t - a[0]) / (b[0] - a[0]));
};

/** How much of the way to go in this frame; the page sets it from the time that has passed. */
export const pace = { step: 0.14 };

/** Something that turns: it eases to where it should be, the short way round. */
export class Turner {
  constructor(node, centre = "") {
    this.node = node;
    this.centre = centre;
    this.angle = null;
  }

  /** Returns whether it is still moving. */
  to(target, ease) {
    let gap = this.angle === null ? 0 : ((((target - this.angle) % 360) + 540) % 360) - 180;
    if (this.angle === null || !ease || Math.abs(gap) < 0.02) {
      gap = 0;
      this.angle = target;
    } else {
      this.angle += gap * pace.step;
    }
    this.node.setAttribute("transform", `rotate(${n1(this.angle)}${this.centre})`);
    return Math.abs(gap) > 0.05;
  }
}

/** Finds the parts of a face marked with data-p. */
export const parts = (root) =>
  Object.fromEntries([...root.querySelectorAll("[data-p]")].map((node) => [node.dataset.p, node]));
export const show = (node, on) => node.setAttribute("display", on ? "inline" : "none");
/** Writes text or an attribute only when it has changed. */
export const put = (node, value, name) => {
  if (name ? node.getAttribute(name) !== value : node.textContent !== value) {
    if (name) node.setAttribute(name, value);
    else node.textContent = value;
  }
};
