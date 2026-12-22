// The water garden: Art Nouveau. Everything starts at the foot of the dial and
// climbs to the top: the sun, the moon, the hour, the lunation and the year.
import { HOURS, MONTHS, WATCHES, WEEKDAYS } from "./empire-time/index.js";
import {
  arcText, at, blend, circle, divisions, grad, metal, mix, moonPath, n1, parts, plate, put, radial, range, ring,
  sector, show, spokes, text, Turner, whip,
} from "./kit.js";

// Position in the cycle, then the colours of the glass: top, middle, horizon, water.
const SKY = [
  [0, "#7f97bd", "#eeb59c", "#f8d58f", "#a9a08f"],
  [0.05, "#5b9fc9", "#a5d2dc", "#f4e2b0", "#6fa7a0"],
  [0.25, "#3e8fc6", "#86c6dc", "#d6ecd4", "#4f9d97"],
  [0.44, "#5b93bd", "#b4cfcb", "#f5d9a0", "#6b9a90"],
  [0.5, "#5d4b88", "#d4766c", "#f3a558", "#8a6470"],
  [0.55, "#20265c", "#41336f", "#8a4d78", "#2f2f5a"],
  [0.75, "#0d1540", "#18286a", "#2b4482", "#122450"],
  [0.95, "#27376f", "#5b5a92", "#b98598", "#3f4a72"],
  [1, "#7f97bd", "#eeb59c", "#f8d58f", "#a9a08f"],
];
// Stone, Air, Water, Fire, Wood and Metal, as enamels.
const ENAMEL = ["#4f5b6b", "#5f93a6", "#1f6f7a", "#a63f26", "#5f6f2c", "#80602c"];

/** Where a day stands on the year, in degrees up from the foot. */
const yearAngle = (day, leap) => {
  if (leap && day === 168) return 182;
  const d = leap && day > 168 ? day - 1 : day;
  if (d <= 3) return (d - 1) * 4 + 2;
  if (d <= 165) return 12 + (d - 4) + 0.5;
  if (d <= 168) return 174 + (d - 166) * 4 + 2;
  if (d <= 330) return 186 + (d - 169) + 0.5;
  return 348 + (d - 331) * 4 + 2;
};
const lower = (a) => ((a % 360) + 360) % 360 > 95 && ((a % 360) + 360) % 360 < 265;

const lily = (x, y, k, petal, heart) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${[-62, 62, -36, 36, 0]
    .map((a, i) => `<path transform="rotate(${a})" d="M0 0C-17 -16 -13 -40 0 -54C13 -40 17 -16 0 0Z" fill="${mix(petal, "#ffffff", i * 0.09)}" stroke="#4a3514" stroke-width="2"/>`)
    .join("")}<path d="M-9 -3Q0 -22 9 -3Z" fill="${heart}"/></g>`;

export const nouveau = (svg) => {
  const brass = metal("#7a5418", "#c1913c", "#f0d488", { turns: 2, shine: "#fff3cf" });
  const bronze = metal("#33240f", "#5c4320", "#a07a3c", { turns: 3, offset: 0.2, shine: "#a87f3c" });

  // The bezel is the year: one degree to each day of a month, four to each day outside them.
  const months = MONTHS.map((_, i) => 180 + (i < 6 ? 12 + i * 27 : 186 + (i - 6) * 27));
  const seasonOf = (m) => [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 0][m];
  const studs = [1, 2, 3, 166, 167, 169, 332, 333, 334].map((d) => 180 + yearAngle(d, true));
  const bezel =
    months.map((a, m) => `<path d="${sector(476, 446, a + 0.6, a + 26.4)}" fill="${ENAMEL[seasonOf(m)]}" stroke="#4a3210" stroke-width="1.5"/>`).join("") +
    `<path d="${sector(476, 446, 168.6, 191.4)}" fill="${ENAMEL[0]}" stroke="#4a3210" stroke-width="1.5"/>` +
    `<path d="${sector(476, 446, 354.6, 365.4)}" fill="${ENAMEL[3]}" stroke="#4a3210" stroke-width="1.5"/>` +
    months.map((a, m) => arcText(MONTHS[m].name, 461, a + 13.5, 23, { flip: lower(a + 13.5), span: 13, cls: "cream" })).join("") +
    `<path d="${spokes(442, 432, months.flatMap((a) => range(27, (d) => a + d + 0.5)))}" stroke="#4a3210" stroke-width="1.6"/>` +
    `<path d="${spokes(444, 430, months.flatMap((a, m) => (m < 6 ? [0, 6, 15, 24] : [0, 3, 12, 21]).map((d) => a + d)))}" stroke="#4a3210" stroke-width="3"/>` +
    studs.map((a, i) => circle(8, "url(#nPearl)", `data-p="stud${i}" stroke="#4a3210" stroke-width="2"`, at(461, a))).join("") +
    circle(6, "#3a2c14", `data-p="calibration" stroke="#4a3210" stroke-width="2"`, at(485, 2));

  // The two rings, engraved both ways up, since the carriage carries them right round the year.
  const engrave = (flip) =>
    `<g data-p="rows${flip ? 1 : 0}">${["First week", "Second week", "Third week", "Fourth week"].map((w, i) => arcText(w, 407, i * 72, 24, { cls: "dark", flip, span: 34 })).join("")}${arcText("", 407, 288, 24, { cls: "dark", flip, span: 34, more: `data-p="own${flip ? 1 : 0}"` }).replace("<textPath ", `<textPath data-p="ownText${flip ? 1 : 0}" `)}</g>` +
    `<g data-p="days${flip ? 1 : 0}">${[...WEEKDAYS, "❦"].map((w, i) => arcText(w, 367, i * 36, 25, { cls: "cream", flip, span: 17 })).join("")}</g>`;

  const glassR = [203, 166, 122, 74, 26];
  const swirl = (r) => 30 * Math.sin((r / 203) * Math.PI * 0.8);
  const panes = [];
  for (let k = 0; k < 4; k++) {
    const count = [24, 24, 12, 12][k];
    for (let i = 0; i < count; i++) {
      const [a, b] = [(i * 360) / count, ((i + 1) * 360) / count];
      const [r1, r0] = [glassR[k], glassR[k + 1]];
      const edge = (base, from, to) => range(6, (j) => from + ((to - from) * j) / 5).map((r) => at(r, base + swirl(r)).join(" "));
      const arc = (r, from, to) => range(5, (j) => at(r, from + ((to - from) * j) / 4 + swirl(r)).join(" "));
      const mid = at((r1 + r0) / 2, (a + b) / 2 + swirl((r1 + r0) / 2));
      panes.push({ d: `M${[...edge(a, r0, r1), ...arc(r1, a, b), ...edge(b, r1, r0), ...arc(r0, b, a)].join("L")}Z`, y: mid[1], j: ((i * 7 + k * 5) % 9) / 9 });
    }
  }
  const stars = range(34, (i) => at(40 + ((i * 53) % 150), (i * 137.5) % 360)).filter(([, y]) => y < 70);

  const minuteMarks = [0, 9, 18, 27, 36, 27, 18, 9].map((_, i) => ({ a: 180 + i * 45, i }));
  const corner = (turn) =>
    `<g transform="${turn}">${["", "matrix(0 1 1 0 0 0)"]
      .map((m) => {
        const c = [
          whip([[-478, -60], [-505, -170], [-478, -300], [-405, -372], [-362, -412], [-368, -462], [-414, -462], [-448, -462], [-456, -424], [-430, -414]], 17),
          whip([[-487, -130], [-470, -240], [-440, -270], [-392, -300]], 9),
          whip([[-470, -290], [-498, -340], [-498, -420], [-476, -470]], 9),
        ].join("");
        return `<g transform="${m}"><path d="${c}" fill="#2b1c08" opacity=".45" transform="translate(${m ? "5 3" : "3 5"})"/><path d="${c}" fill="url(#nBrass)"/><path d="M-474 -288C-450 -262 -432 -262 -418 -284C-436 -300 -456 -302 -474 -288Z" fill="#2f7d6c" stroke="#3a2c14" stroke-width="2"/></g>`;
      })
      .join("")}<g transform="translate(-392 -392) rotate(-45)">${lily(0, 22, 0.95, "#e9b7ae", "#e2a63a")}</g></g>`;

  const mainHand = `M-5 40C-9 20 -7 -30 -4 -84L4 -84C7 -30 9 20 5 40Q0 52 -5 40ZM-5 -176C-13 -198 -3 -216 0 -258C3 -216 13 -198 5 -176Z`;
  const minuteHand = `M-3 46C-8 20 -4 -60 -9 -120C-12 -160 -3 -190 0 -240C3 -190 12 -160 9 -120C4 -60 8 20 3 46Z`;

  svg.innerHTML = `<defs>${plate("nBrass", brass)}${plate("nBronze", bronze)}
    ${radial("nPearl", [[0, "#fffdf2"], [0.5, "#e8dcc0"], [1, "#9a855a"]], 'cx=".35" cy=".3"')}
    ${radial("nSun", [[0, "#fff6cf"], [0.6, "#ffd257"], [1, "#e0862a"]])}
    ${radial("nMoon", [[0, "#ffffff"], [0.7, "#dfe6ee"], [1, "#9fb0c4"]], 'cx=".4" cy=".35"')}
    ${grad("nHand", [[0, "#fbe8ae"], [0.5, "#a8762a"], [1, "#5f3f12"]], [0, 0, 1, 0])}
    ${grad("nShine", [[0, "#ffffff", 0.3], [0.5, "#ffffff", 0.02], [1, "#ffffff", 0]], [0.1, 0, 0.6, 1])}
    <clipPath id="nGlass"><circle r="203"/></clipPath></defs>
  <style>.nv{font-family:Federo,"Gill Sans",sans-serif}.nv .cream{fill:#fdf3d8}.nv .dark{fill:#33230b}</style>
  <g class="nv">
    ${["", "scale(-1 1)", "scale(1 -1)", "scale(-1 -1)"].map(corner).join("")}
    ${circle(494, "#1d1306", 'opacity=".5"', [5, 9])}${ring(490, 200, "url(#nBrass)")}
    ${ring(490, 484, "none", 'stroke="#5b3d10" stroke-width="2"')}${bezel}
    ${ring(430, 389, "url(#nBrass)", 'stroke="#3d2a0c" stroke-width="3"')}
    ${ring(389, 347, "url(#nBronze)", 'stroke="#2a1c08" stroke-width="3"')}
    ${engrave(false)}${engrave(true)}
    ${ring(346, 311, "#14264f", 'stroke="#2a1c08" stroke-width="3"')}
    <path d="${range(60, (i) => { const [x, y] = at(318 + ((i * 11) % 22), i * 6 + 2); return `M${x} ${y}h.01`; }).join("")}" stroke="#f1d98a" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>
    <g data-p="moonArm"><g transform="translate(0 -328.5)"><g data-p="moonUp">${circle(15.5, "#3a4772", 'stroke="#e9cf86" stroke-width="2"')}<path data-p="moon" fill="url(#nMoon)"/></g></g></g>
    ${ring(310, 263, "#f4ead0", 'data-p="band" stroke="#3d2a0c" stroke-width="3"')}
    <g data-p="hours">${HOURS.map((h, i) => arcText(h.name, 286.5, 195 + i * 30, 24, { flip: lower(195 + i * 30), span: 15, more: `data-p="h${i}"`, cls: "dark" })).join("")}<path d="${spokes(310, 263, divisions(12))}" stroke="#3d2a0c" stroke-width="2.5"/></g>
    <g data-p="watches">${WATCHES.map((h, i) => arcText(h.name, 286.5, 210 + i * 60, 28, { flip: lower(210 + i * 60), span: 29, more: `data-p="w${i}"`, cls: "cream" })).join("")}<path d="${spokes(310, 263, divisions(6))}" stroke="#d9b65e" stroke-width="2.5"/></g>
    ${ring(263, 245, "url(#nBrass)", 'stroke="#3d2a0c" stroke-width="2"')}
    <path d="${spokes(260, 250, divisions(96))}" stroke="#33230b" stroke-width="2"/><path d="${spokes(263, 245, divisions(12))}" stroke="#33230b" stroke-width="5"/>
    <path data-p="rise" d="${sector(244, 205, 180, 360)}" fill="#3f7a52" stroke="#2a1c08" stroke-width="2"/>
    <path data-p="fall" d="${sector(244, 205, 0, 180)}" fill="#a04a26" stroke="#2a1c08" stroke-width="2"/>
    <path d="${spokes(244, 238, divisions(72))}" stroke="#fdf3d8" stroke-width="1.6"/><path d="${spokes(244, 234, divisions(8))}" stroke="#fdf3d8" stroke-width="3"/>
    ${minuteMarks.map(({ a, i }) => { const [x, y] = at(220, a); return text("", x, y, 23, "cream", `data-p="m${i}"`); }).join("")}
    ${range(8, (i) => { const a = 202.5 + i * 45; const [x, y] = at(222, a); return i < 4
      ? `<g transform="translate(${x} ${y}) rotate(${a + 90})"><path d="M0 9V-2M0 5Q-8 4 -9 -4Q-1 -4 0 5Q8 4 9 -4Q1 -4 0 5M0 -2Q-5 -7 0 -13Q5 -7 0 -2Z" fill="#a9d68f" stroke="#dcefc6" stroke-width="1.3"/></g>`
      : `<g transform="translate(${x} ${y}) rotate(${a + 60})"><path d="M0 11Q-10 2 0 -12Q10 2 0 11ZM0 13V-8" fill="#eba14e" stroke="#ffe0ad" stroke-width="1.3"/></g>`; }).join("")}
    <g clip-path="url(#nGlass)">${panes.map((p, i) => `<path data-p="pane${i}" d="${p.d}" stroke="#3a2a10" stroke-width="3.2"/>`).join("")}
      <g data-p="stars" fill="#ffe9a8">${stars.map(([x, y], i) => `<path transform="translate(${x} ${y}) scale(${0.6 + (i % 3) * 0.3})" d="M0 -7L1.6 -1.6L7 0L1.6 1.6L0 7L-1.6 1.6L-7 0L-1.6 -1.6Z"/>`).join("")}</g>
      <path d="M-210 118Q-150 106 -96 116T20 114T130 116T210 112" fill="none" stroke="#3a2a10" stroke-width="4"/>
      ${[[-92, 150, 60], [84, 158, 66], [0, 184, 84]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="13" fill="#2f7d5c" stroke="#33230b" stroke-width="3"/>`).join("")}
      ${lily(-92, 150, 0.8, "#f3d3cd", "#e2a63a")}${lily(84, 158, 0.86, "#f6ead2", "#e2a63a")}${lily(0, 186, 1.05, "#e6a7a4", "#e2a63a")}
    </g>
    <circle r="204" fill="none" stroke="url(#nBrass)" stroke-width="7"/>${circle(28, "url(#nBrass)", 'stroke="#33230b" stroke-width="2"')}
    <circle r="203" fill="url(#nShine)"/>
    <g data-p="carriage">
      <path d="${sector(431, 346, -17.5, 17.5)}" fill="#fff4cf" opacity=".2"/>
      <g fill="url(#nHand)" stroke="#33230b" stroke-width="1.5">
        ${["", "scale(-1 1)"].map((m) => `<path transform="${m}" d="${whip([[100, -330], [122, -352], [126, -392], [122, -416], [112, -440], [60, -424], [6, -436]], 13, { from: 0.3, to: 0.5 })}"/><path transform="${m}" d="${whip([[118, -372], [140, -380], [154, -400], [146, -418], [138, -430], [124, -422], [130, -410]], 8)}"/>`).join("")}
        <path d="M0 -414C-13 -424 -10 -436 0 -452C10 -436 13 -424 0 -414Z"/>
      </g>${circle(5, "#d6463a", 'stroke="#33230b"', [0, -426])}
    </g>
    <g opacity=".3" transform="translate(5 8)"><path data-p="mainShade" d="${mainHand}"/><path data-p="minuteShade" d="${minuteHand}"/></g>
    <g data-p="main"><path d="${mainHand}" fill="url(#nHand)" stroke="#33230b" stroke-width="1.5"/>
      <g transform="translate(0 -130)"><g data-p="sun">${range(16, (i) => `<path transform="rotate(${i * 22.5})" d="M-6 -28Q${i % 2 ? 7 : -1} -40 0 -${i % 2 ? 47 : 54}Q${i % 2 ? -2 : 8} -38 6 -28Z" fill="#f2b03c" stroke="#7a4c12" stroke-width="1.3"/>`).join("")}${circle(29, "url(#nSun)", 'stroke="#7a4c12" stroke-width="2"')}</g>
      <g data-p="moonHead">${circle(46, "#1a2858", 'stroke="url(#nHand)" stroke-width="5"')}<path d="M10 -36A37 37 0 1 0 10 36A29 29 0 1 1 10 -36Z" fill="url(#nMoon)"/><path transform="translate(17 0)" d="M0 -13L3 -3L13 0L3 3L0 13L-3 3L-13 0L-3 -3Z" fill="#ffe9a8"/></g></g></g>
    <g data-p="minute"><path d="${minuteHand}" fill="#fbf1d6" stroke="#33230b" stroke-width="2"/><path d="M0 -40V-205" stroke="#a8762a" stroke-width="1.5"/></g>
    <g data-p="pulse"><path d="M0 60L-1.6 0L0 -236L1.6 0Z" fill="#c8362c" stroke="#5a120c" stroke-width=".8"/><path transform="translate(0 60)" d="M0 -14L4 -4L14 0L4 4L0 14L-4 4L-14 0L-4 -4Z" fill="#c8362c" stroke="#5a120c"/></g>
    ${circle(13, "url(#nPearl)", 'stroke="#33230b" stroke-width="2"')}
  </g>`;

  const p = parts(svg);
  const turn = Object.fromEntries(["carriage", "moonArm", "main", "minute", "pulse", "rows0", "rows1", "days0", "days1", "mainShade", "minuteShade"].map((k) => [k, new Turner(p[k])]));
  let shown = "";

  return (s, ease) => {
    const year = 180 + yearAngle(s.f.dayOfYear, s.leap);
    const row = s.f.weekOfMonth === null ? 4 : s.f.weekOfMonth - 1;
    const day = s.weekday === -1 ? 9 : s.weekday;
    const moving = [
      turn.carriage.to(year, ease),
      turn.main.to(180 + s.half * 360, ease),
      turn.minute.to(180 + s.unit * 360, ease),
      turn.pulse.to(180 + s.pulse * 360, ease),
      turn.moonArm.to(180 + s.moon.phase * 360, ease),
      ...["rows0", "rows1"].map((k) => turn[k].to(year - row * 72, ease)),
      ...["days0", "days1"].map((k) => turn[k].to(year - day * 36, ease)),
    ].some(Boolean);
    turn.mainShade.to(180 + s.half * 360, ease);
    turn.minuteShade.to(180 + s.unit * 360, ease);
    put(p.moon, moonPath(s.moon.phase, 14), "d");
    put(p.moonUp, `rotate(${n1(-turn.moonArm.angle)})`, "transform");

    const key = `${s.f.year}:${s.f.dayOfYear}:${s.f.name}:${s.f.minute}:${s.f.rising}`;
    if (key === shown) return moving;
    shown = key;
    const under = lower(year);
    for (const k of ["rows", "days"]) {
      show(p[`${k}0`], !under);
      show(p[`${k}1`], under);
    }
    // The ring's fifth place carries the name of a day that is in no month.
    for (const k of ["ownText0", "ownText1"]) put(p[k], s.f.intercalary ?? "❦");
    studs.forEach((_, i) => {
      const lit = s.f.intercalary && s.place === [1, 2, 3, 166, 167, 168, 331, 332, 333][i] && s.f.weekday;
      put(p[`stud${i}`], lit ? "#ff5a3c" : "url(#nPearl)", "fill");
    });
    show(p.calibration, s.leap);
    put(p.calibration, s.f.intercalary === "Calibration Day" ? "#ff5a3c" : "#f7e2a0", "fill");
    show(p.hours, !s.night);
    show(p.watches, s.night);
    show(p.sun, !s.night);
    show(p.moonHead, s.night);
    put(p.band, s.night ? "#16234f" : "#f6edd6", "fill");
    range(12, (i) => put(p[`h${i}`], i === s.index ? "#b3261a" : "#33230b", "fill"));
    range(6, (i) => put(p[`w${i}`], i === s.index ? "#ffd257" : "#cfd6ea", "fill"));
    for (const k of range(12, (i) => `h${i}`)) p[k].style.fill = p[k].getAttribute("fill");
    for (const k of range(6, (i) => `w${i}`)) p[k].style.fill = p[k].getAttribute("fill");
    [0, 9, 18, 27, 36, 27, 18, 9].forEach((m, i) => put(p[`m${i}`], String(m * (s.night ? 2 : 1))));
    put(p.rise, s.f.rising ? "#3a8054" : "#22402f", "fill");
    put(p.fall, s.f.rising ? "#4d2817" : "#b04c24", "fill");
    const t = s.cycle;
    const [top, mid, low, water] = [1, 2, 3, 4].map((c) => blend(SKY, t, c));
    panes.forEach((g, i) => {
      const y = g.y;
      const base = y > 112 ? water : y > 0 ? mix(mid, low, Math.min(1, y / 112)) : mix(mid, top, Math.min(1, -y / 190));
      put(p[`pane${i}`], mix(base, g.j > 0.5 ? "#ffffff" : "#1b2a4a", Math.abs(g.j - 0.5) * 0.34), "fill");
    });
    p.stars.style.opacity = s.night ? Math.min(1, Math.sin((t - 0.5) * 2 * Math.PI) * 4) : 0;
    return moving;
  };
};
