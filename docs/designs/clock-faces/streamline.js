// The rocket set: Streamline Moderne. A wireless for tuning in the time. The
// minute is a rocket, up from its pad to the name of the hour and down again.
import { HOURS, INTERCALARIES, MONTHS, WATCHES, WEEKDAYS } from "./empire-time/index.js";
import {
  arcText, at, blend, circle, clamp, divisions, grad, metal, mix, moonPath, n1, pace, parts, plate, put, radial, range, ring,
  sector, show, spokes, text, Turner,
} from "./kit.js";

const SKY = [
  [0, "#5c7fae", "#ffc49a"], [0.05, "#4aa3c7", "#ffe6b5"], [0.25, "#2f9fc4", "#c4ecdf"], [0.44, "#4a9cc0", "#ffe0a3"],
  [0.5, "#4a3f86", "#ff8a5c"], [0.55, "#1b1f55", "#8a3f78"], [0.75, "#0a1036", "#243a78"], [0.95, "#1f2f6a", "#9a7aa0"], [1, "#5c7fae", "#ffc49a"],
];
const ARCH = 78;
const PAD = 168;

/** Along the tuning scale of a leap year. The ten days outside the months have wider steps. */
const X = (day) => {
  const outside = clamp(day, 0, 3) + clamp(day - 165, 0, 4) + clamp(day - 331, 0, 3);
  return -434 + outside * 13 + ((day - outside) * 738) / 324 - (outside === clamp(day - 1, 0, 3) + clamp(day - 166, 0, 4) + clamp(day - 332, 0, 3) ? 1.1 : 6.5);
};

export const streamline = (svg) => {
  const chrome = metal("#5d6870", "#aeb9bf", "#f6fafb", { turns: 3, offset: 0.08, grain: 0.03 });
  const months = MONTHS.map((m, i) => ({ name: m.name, from: i < 6 ? 4 + i * 27 : 170 + (i - 6) * 27 }));
  const others = [1, 2, 3, 166, 167, 168, 169, 332, 333, 334].map((day, i) => ({ day, name: INTERCALARIES[i] }));
  const towers = [[-150, 40, 54], [-118, 62, 40], [-86, 34, 30], [-60, 88, 34], [-30, 54, 30], [26, 70, 36], [58, 40, 30], [84, 92, 32], [114, 50, 40], [148, 30, 50]];

  svg.innerHTML = `<defs>${plate("sChrome", chrome)}
    ${grad("sBody", [[0, "#2aa79b"], [0.5, "#0f7f78"], [1, "#07524f"]])}
    ${grad("sBand", [[0, "#ffffff"], [0.3, "#c9d2d6"], [0.5, "#6d7a82"], [0.58, "#eef3f5"], [1, "#87949b"]])}
    ${grad("sRocket", [[0, "#87949b"], [0.35, "#ffffff"], [0.7, "#c2ccd1"], [1, "#59656d"]], [0, 0, 1, 0])}
    ${grad("sRed", [[0, "#8f1d14"], [0.4, "#ff6a50"], [1, "#a8241a"]], [0, 0, 1, 0])}
    ${grad("sSky", [[0, "#2f9fc4"], [1, "#c4ecdf"]])}
    ${grad("sScale", [[0, "#ffd98c"], [0.5, "#fff3cd"], [1, "#ffcf78"]])}
    ${grad("sGlass", [[0, "#ffffff", 0.4], [0.5, "#ffffff", 0.04], [1, "#ffffff", 0]])}
    ${radial("sSun", [[0, "#fffbe0"], [0.7, "#ffdf6b"], [1, "#ffb52e"]])}
    ${radial("sLamp", [[0, "#fff6d0"], [0.5, "#ffb040"], [1, "#c0430f"]])}
    <clipPath id="sPort"><circle r="196"/></clipPath></defs>
  <style>.sl{font-family:Righteous,"Futura",sans-serif}.sl .script{font-family:Yellowtail,cursive}</style>
  <g class="sl">
    <path d="M-496 470V-50C-496 -310 -290 -498 0 -498S496 -310 496 -50V470Q496 496 470 496H-470Q-496 496 -496 470Z" fill="url(#sBody)"/>
    <path d="M-484 466V-50C-484 -302 -282 -486 0 -486S484 -302 484 -50" fill="none" stroke="#8fe0d3" stroke-width="3" opacity=".55"/>
    ${[196, 216, 236].map((y, i) => `<rect x="-496" y="${y}" width="${230 - i * 26}" height="11" rx="5.5" fill="url(#sBand)"/><rect x="${266 + i * 26}" y="${y}" width="${230 - i * 26}" height="11" rx="5.5" fill="url(#sBand)"/>`).join("")}
    <g transform="translate(0 -96)">
      ${circle(388, "#05403d", 'opacity=".5"', [0, 10])}${ring(384, 270, "url(#sChrome)")}
      ${ring(372, 331, "#fbf3dc", 'stroke="#59656d" stroke-width="2"')}${ring(326, 289, "#c33a26", 'stroke="#59656d" stroke-width="2"')}
      <g data-p="days">${WEEKDAYS.map((w, i) => arcText(w, 351.5, i * 36, 26, { span: 18, more: `fill="${i === 8 ? "#c33a26" : "#173c40"}"` })).join("")}${arcText("✦ ✦ ✦", 351.5, 324, 26, { span: 18, more: 'fill="#c33a26"' })}<path d="${spokes(372, 331, divisions(10).map((a) => a + 18))}" stroke="#59656d" stroke-width="3"/></g>
      <g data-p="rows">${["First week", "Second week", "Third week", "Fourth week"].map((w, i) => arcText(w, 307.5, i * 72, 24, { span: 36, more: 'fill="#fff3d6"' })).join("")}${arcText("", 307.5, 288, 20, { span: 36 }).replace("<textPath ", '<textPath data-p="own" fill="#ffe27a" ')}<path d="${range(5, (i) => sector(326, 289, i * 72 + 35.2, i * 72 + 36.8)).join("")}" fill="#fbf3dc"/></g>
      ${circle(284, "#173c40")}<g data-p="lamps">${range(72, (i) => circle(4.2, "#6d3a24", `data-p="l${i}"`, at(276, i * 5))).join("")}</g>
      ${ring(268, 202, "#fbf3dc", 'data-p="band"')}
      <path data-p="now" fill="#ffc94d"/>
      <g data-p="hours" fill="#173c40">${HOURS.map((h, i) => arcText(h.name, 226, 15 + i * 30, 19.5, { flip: i > 2 && i < 9, span: 15 })).join("")}<path d="${spokes(268, 202, divisions(12))}" stroke="#173c40" stroke-width="3"/></g>
      <g data-p="watches" fill="#e9f2f4">${WATCHES.map((h, i) => arcText(h.name, 226, 30 + i * 60, 25, { flip: i > 0 && i < 5 && i !== 0, span: 30 })).join("")}<path d="${spokes(268, 202, divisions(6))}" stroke="#9fb7c4" stroke-width="3"/></g>
      <path data-p="ticks" d="${spokes(266, 254, divisions(96))}" stroke="#173c40" stroke-width="2"/><path data-p="ticks12" d="${spokes(268, 248, divisions(12))}" stroke="#173c40" stroke-width="5"/>
      <g clip-path="url(#sPort)"><rect x="-200" y="-200" width="400" height="400" fill="url(#sSky)"/>
        <g data-p="stars" fill="#fff">${range(30, (i) => { const [x, y] = at(30 + ((i * 47) % 165), -90 + ((i * 71) % 180)); return circle(1.4 + (i % 3) * 0.8, "#fff", "", [x, y]); }).join("")}<g transform="translate(70 -40)"><ellipse rx="26" ry="6" fill="none" stroke="#ffd9a0" stroke-width="3" transform="rotate(-18)"/>${circle(12, "#e2906a")}<path d="M-25 7.700A26 6 -18 0 0 25 -8" fill="none" stroke="#ffd9a0" stroke-width="3"/></g></g>
        <g data-p="orb"><g transform="translate(0 -108)"><g data-p="orbUp"><g data-p="sun">${circle(23, "url(#sSun)")}</g><g data-p="moonOrb">${circle(22, "#39477a")}<path data-p="moon" fill="#f3f6ff"/></g></g></g></g>
        <path data-p="hills" d="M-200 90Q-140 52 -70 78T60 70T200 84V200H-200Z"/>
        <g data-p="city">${towers.map(([x, h, w]) => `<path d="M${x - w / 2} 200V${96 - h + 12}Q${x - w / 2} ${96 - h} ${x - w / 2 + 12} ${96 - h}H${x + w / 2 - 12}Q${x + w / 2} ${96 - h} ${x + w / 2} ${96 - h + 12}V200Z"/>`).join("")}<path d="M-60 8V-26M84 4V-34" stroke-width="4" data-p="masts"/></g>
        <g data-p="windows" fill="#ffd56a">${towers.flatMap(([x, h, w], t) => range(Math.floor((h + 6) / 15), (r) => [0, 1].map((c) => ((t * 3 + r * 2 + c) % 4 ? `<rect x="${n1(x - w / 2 + 6 + (c * (w - 6)) / 2)}" y="${104 - h + r * 15}" width="${w / 2 - 9}" height="5" rx="2"/>` : "")).join(""))).join("")}</g>
        <path d="M-200 118H200V200H-200Z" fill="#0c4b49"/><path d="M-200 118H200" stroke="#7fd6c8" stroke-width="3"/>
      </g>
      <path d="M${at(PAD, -ARCH).join(" ")}A${PAD} ${PAD} 0 0 1 ${at(PAD, ARCH).join(" ")}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1 8" stroke-linecap="round" opacity=".9"/>
      ${range(9, (i) => { const a = -ARCH + (i * ARCH) / 4; const [x, y] = at(134, a); const [c, d] = at(PAD, a); return `${circle(i === 4 ? 7 : 4, i > 4 ? "#ffb39f" : "#fff", "", [c, d])}${text("", x, y, 22, "", `data-p="m${i}" fill="${i > 4 ? "#ffd9cf" : "#fff"}" stroke="#0a1036" stroke-width="4" paint-order="stroke"`)}`; }).join("")}
      <g data-p="rocketArm"><g transform="translate(0 -${PAD})"><g data-p="rocket">
        <path data-p="flame" d="M-7 27Q-9 44 0 60Q9 44 7 27Z" fill="#ffb52e"/><path d="M-10 14L-23 34L-9 28ZM10 14L23 34L9 28Z" fill="url(#sRed)"/>
        <path d="M-10 28Q-17 -8 0 -40Q17 -8 10 28Z" fill="url(#sRocket)" stroke="#3a464d"/><path d="M-9 -20Q-5 -32 0 -40Q5 -32 9 -20Z" fill="url(#sRed)"/>${circle(4.5, "#1b5f6b", 'stroke="#3a464d" stroke-width="1.5"', [0, -6])}<path d="M-2 14H2V36L0 40L-2 36Z" fill="url(#sRed)"/></g></g></g>
      <path d="M-134 126H134Q142 126 142 134T134 142H-134Q-142 142 -142 134T-134 126Z" fill="none"/>
      ${text("", 0, 152, 26, "", 'data-p="sign"')}
      ${ring(204, 196, "url(#sChrome)", 'stroke="#59656d"')}
      <g data-p="main"><g transform="translate(0 -263) scale(.55)"><path d="M0 -25L13 6Q9 40 0 47Q-9 40 -13 6Z" fill="url(#sRed)" stroke="#5a120c" stroke-width="2"/><path d="M0 -17L4 4Q3 26 0 33" fill="none" stroke="#ffd9cf" stroke-width="2"/></g></g>
      <circle r="268" fill="url(#sGlass)" opacity=".5"/>
      <path d="M-86 -378Q0 -396 86 -378L77 -285Q0 -297 -77 -285Z" fill="#fff" opacity=".16"/><path d="M-86 -378Q0 -396 86 -378M-77 -285Q0 -297 77 -285M-86 -378L-77 -285M86 -378L77 -285" fill="none" stroke="url(#sBand)" stroke-width="7" stroke-linecap="round"/><path d="M-13 -400H13L0 -374Z" fill="url(#sRed)" stroke="#5a120c"/>
    </g>
    <rect x="-470" y="312" width="940" height="164" rx="82" fill="url(#sBand)"/><rect x="-460" y="322" width="920" height="144" rx="72" fill="#173c40"/><rect x="-452" y="330" width="904" height="128" rx="64" fill="url(#sScale)"/>
    <path d="${range(334, (i) => `M${n1(X(i + 1))} 394v8`).join("")}" stroke="#7a4a16" stroke-width="1"/>
    <path d="M-434 394H434" stroke="#7a4a16" stroke-width="2"/>
    ${months.map((m, i) => `<path d="M${n1(X(m.from) - 1.3)} 384V412M${n1(X(m.from + 26) + 1.3)} 384V412" stroke="#7a4a16" stroke-width="2.5"/><text x="${n1(X(m.from + 13))}" y="${i % 2 ? 378 : 432}" font-size="20" text-anchor="middle" fill="#5a2a10" data-p="mo${i}">${m.name}</text>`).join("")}
    ${others.map(({ day }, i) => circle(5, day === 168 ? "#1c8f86" : "#c33a26", `data-p="o${i}"`, [n1(X(day)), 398])).join("")}
    <g data-p="needle"><path d="M-1.5 336H1.5V452H-1.5Z" fill="#c33a26"/><path d="M-9 332H9L0 346ZM-9 456H9L0 442Z" fill="#c33a26"/></g>
    <g transform="translate(0 276)"><rect x="-214" y="-32" width="428" height="62" rx="31" fill="url(#sBand)"/><rect x="-206" y="-25" width="412" height="48" rx="24" fill="#0b3b3a"/><text data-p="badge" class="script" y="13" font-size="43" text-anchor="middle" fill="#fff3cd"></text></g>
    <g transform="translate(-418 292)">${circle(16, "url(#sBand)")}<circle data-p="leap" r="11"/></g><text x="-394" y="299" font-size="19" fill="#d8f3ec">Calibration year</text>
    <text x="434" y="299" font-size="24" text-anchor="end" fill="#fff3cd" data-p="year"></text>
  </g>`;

  const p = parts(svg);
  const turn = Object.fromEntries(["days", "rows", "main", "rocketArm", "rocket", "orb"].map((k) => [k, new Turner(p[k])]));
  const sky = svg.querySelectorAll("#sSky stop");
  let shown = "";
  let lamp = -1;
  let needle = null;

  return (s, ease) => {
    const row = s.f.weekOfMonth === null ? 4 : s.f.weekOfMonth - 1;
    // On an ordinary year's scale, the Calibration Day step is passed over.
    const day = !s.leap && s.f.dayOfYear > 167 ? s.f.dayOfYear + 1 : s.f.dayOfYear;
    const goal = X(day);
    needle = needle === null || !ease || Math.abs(goal - needle) < 0.3 ? goal : needle + (goal - needle) * pace.step;
    put(p.needle, `translate(${n1(needle)} 0)`, "transform");
    const moving = [
      needle !== goal,
      turn.days.to(-(s.weekday === -1 ? 9 : s.weekday) * 36, ease),
      turn.rows.to(-row * 72, ease),
      turn.main.to(s.half * 360, ease),
      turn.rocketArm.to(-ARCH + s.unit * ARCH * 2, ease),
      turn.rocket.to(s.f.rising ? 90 : -90, ease),
      turn.orb.to(-96 + s.half * 192, ease),
    ].some(Boolean);
    put(p.orbUp, `rotate(${n1(-turn.orb.angle)})`, "transform");
    if (s.f.pulse !== lamp) {
      lamp = s.f.pulse;
      range(72, (i) => put(p[`l${i}`], i === lamp ? "#fff1b8" : i < lamp ? "url(#sLamp)" : "#5a3a2c", "fill"));
    }
    const key = `${s.f.year}:${s.f.dayOfYear}:${s.f.name}:${s.f.minute}:${s.f.rising}`;
    if (key === shown) return moving;
    shown = key;
    const step = s.night ? 60 : 30;
    put(p.now, sector(268, 202, s.index * step, (s.index + 1) * step), "d");
    put(p.now, s.night ? "#3d5fae" : "#ffc94d", "fill");
    put(p.band, s.night ? "#142a5c" : "#fbf3dc", "fill");
    show(p.hours, !s.night);
    show(p.watches, s.night);
    for (const k of ["ticks", "ticks12"]) put(p[k], s.night ? "#e9f2f4" : "#173c40", "stroke");
    show(p.sun, !s.night);
    show(p.moonOrb, s.night);
    put(p.moon, moonPath(s.moon.phase, 20), "d");
    const [top, low] = [blend(SKY, s.cycle, 1), blend(SKY, s.cycle, 2)];
    sky[0].setAttribute("stop-color", top);
    sky[1].setAttribute("stop-color", low);
    put(p.hills, mix(low, "#0c4b49", 0.45), "fill");
    put(p.city, mix(top, "#0b2b3a", 0.62), "fill");
    put(p.masts, mix(top, "#0b2b3a", 0.62), "stroke");
    const dark = s.night ? Math.min(1, Math.sin((s.cycle - 0.5) * 2 * Math.PI) * 4) : 0;
    p.stars.style.opacity = dark;
    p.windows.style.opacity = s.night ? 1 : 0.12;
    [0, 9, 18, 27, 36, 27, 18, 9, 0].forEach((m, i) => put(p[`m${i}`], String(m * (s.night ? 2 : 1))));
    put(p.sign, s.f.rising ? "← rising" : "falling →");
    put(p.sign, s.f.rising ? "#fff3cd" : "#ffb39f", "fill");
    put(p.own, s.f.intercalary ?? "✦ ✦ ✦");
    put(p.badge, s.f.intercalary ?? `${MONTHS[s.f.month - 1].name} ${s.f.dayOfMonth}`);
    range(12, (i) => put(p[`mo${i}`], s.f.month === i + 1 ? "#c33a26" : "#5a2a10", "fill"));
    put(p.leap, s.leap ? "url(#sLamp)" : "#0b3b3a", "fill");
    put(p.year, `Year ${s.f.year}`);
    return moving;
  };
};
