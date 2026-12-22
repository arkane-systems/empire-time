// The lift lobby: Art Deco. Three rings turn behind one fixed index, and the
// whole dial changes from ivory to black lacquer at dusk.
import { HOURS, INTERCALARIES, MONTHS, WATCHES, WEEKDAYS } from "./empire-time/index.js";
import {
  arcText, at, circle, divisions, grad, metal, moonPath, parts, plate, put, radial, range, ring, sector, show,
  spokes, text, Turner,
} from "./kit.js";

const NARROW = 8.4;
const WIDE = 23;
// The month ring in order: the turn of the year, six months, midsummer, six months.
const PLACES = (() => {
  const list = [
    ...INTERCALARIES.slice(0, 3).map((name) => ({ name, w: NARROW })),
    ...MONTHS.slice(0, 6).map(({ name }) => ({ name, w: WIDE })),
    ...INTERCALARIES.slice(3, 7).map((name) => ({ name, w: NARROW })),
    ...MONTHS.slice(6).map(({ name }) => ({ name, w: WIDE })),
    ...INTERCALARIES.slice(7).map((name) => ({ name, w: NARROW })),
  ];
  let a = 0;
  for (const place of list) {
    place.a = a + place.w / 2;
    a += place.w;
  }
  return list;
})();

export const deco = (svg) => {
  const brass = metal("#6b4a14", "#b98a35", "#f9e6a6", { turns: 2, offset: 0.1, grain: 0.07 });
  const steel = metal("#5a6066", "#a9b0b5", "#f2f5f6", { turns: 2, offset: 0.1 });
  const C = 406;

  const corner = (sx, sy) => {
    // Rays from the corner, stopped by the month ring, with steps along the edges.
    const rays = range(9, (i) => {
      const a = ((i + 0.5) * 90) / 9;
      const [x, y] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
      return `M0 0L${x * 330} ${y * 330}`;
    }).join("");
    return `<g transform="scale(${sx} ${sy}) translate(-494 -494)"><path d="${rays}" stroke="url(#dBrass)" stroke-width="4"/></g>`;
  };
  const dish = (x, y, inner) =>
    `<g transform="translate(${x} ${y})">${circle(85, "#0c0d0f")}${circle(82, "url(#dRim)")}${circle(73, "#0c0d0f")}${inner}</g>`;

  const face = (night) => {
    const [ground, a, b, ink] = night ? ["#101216", "#191d24", "#2b3440", "#e6ebee"] : ["#f6efdc", "#f1e4c3", "#e2c98f", "#17181b"];
    const metalwork = night ? "url(#dSteel)" : "url(#dBrass)";
    const names = night ? WATCHES : HOURS;
    const step = 360 / names.length;
    const k = night ? "w" : "h";
    return `<g data-p="${night ? "night" : "day"}">${circle(338, ground)}
      <path d="${range(36, (i) => sector(206, 40, i * 10, i * 10 + 5)).join("")}" fill="${b}"/><path d="${range(36, (i) => sector(206, 40, i * 10 + 5, i * 10 + 10)).join("")}" fill="${a}"/>
      ${range(12, (i) => `<path d="${sector(i % 3 ? 178 : 204, 40, i * 30 - 1.6, i * 30 + 1.6)}" fill="${metalwork}"/>`).join("")}
      ${names.map((h, i) => `<path data-p="${k}p${i}" d="${sector(314, 262, i * step + 1, (i + 1) * step - 1)}" fill="none" stroke="${metalwork}" stroke-width="2.5"/>${arcText(h.name, 288, (i + 0.5) * step, night ? 30 : 23, { flip: (i + 0.5) * step > 95 && (i + 0.5) * step < 265, span: step / 2, more: `data-p="${k}${i}"` })}`).join("")}
      <path d="${spokes(334, 322, divisions(96))}" stroke="${ink}" stroke-width="2"/>
      ${range(12, (i) => `<path transform="rotate(${i * 30})" d="M-6 -336H6L0 -314Z" fill="${metalwork}" stroke="${ink}" stroke-width="1"/>`).join("")}
      ${ring(258, 254, metalwork)}${ring(212, 206, metalwork)}
      <path d="${spokes(254, 247, divisions(72))}" stroke="${ink}" stroke-width="1.8"/><path d="${spokes(254, 243, divisions(8))}" stroke="${ink}" stroke-width="4"/>
      ${[0, 9, 18, 27, 36, 27, 18, 9].map((m, i) => { const [x, y] = at(229, i * 45); return text(m * (night ? 2 : 1), x, y, 27, "", `fill="${i > 3 ? (night ? "#ff7a5e" : "#b9261b") : ink}"`); }).join("")}
    </g>`;
  };

  const stack = (name) => {
    const [first, ...rest] = name.replace("'s Day", "’s").replace("Yearsdawn Day", "Years- dawn").replace("Yearsend Day", "Years- end").replace("Calibration Day", "Calib- ration").replace("Midyear’s", "Mid- year").split(" ");
    return [first, rest.join(" ")];
  };

  svg.innerHTML = `<defs>${plate("dBrass", brass)}${plate("dSteel", steel)}
    ${grad("dRim", [[0, "#f9e6a6"], [0.45, "#b98a35"], [0.55, "#6b4a14"], [1, "#d9b35c"]], [0, 0, 1, 1])}
    ${grad("dHand", [[0, "#3a3d42"], [0.5, "#0b0c0e"], [0.5, "#2a2d31"], [1, "#0b0c0e"]], [0, 0, 1, 0])}
    ${grad("dHandNight", [[0, "#ffffff"], [0.5, "#aeb6bb"], [0.5, "#dfe4e7"], [1, "#7d868c"]], [0, 0, 1, 0])}
    ${grad("dGlass", [[0, "#ffffff", 0.22], [0.42, "#ffffff", 0.05], [0.43, "#ffffff", 0]], [0.1, 0, 0.7, 1])}
    ${grad("dBar", [[0, "#6b4a14"], [0.18, "#f9e6a6"], [0.5, "#c99b45"], [0.82, "#f4dc96"], [1, "#6b4a14"]], [0, 0, 1, 0])}
    ${radial("dMoon", [[0, "#ffffff"], [1, "#c5ccd1"]])}</defs>
  <style>.dc{font-family:"Josefin Sans","Century Gothic",sans-serif;font-weight:600}.dc .poiret{font-family:"Poiret One","Josefin Sans",sans-serif;font-weight:700}</style>
  <g class="dc">
    <rect x="-498" y="-498" width="996" height="996" fill="#0f1113"/><rect x="-492" y="-492" width="984" height="984" fill="none" stroke="url(#dBrass)" stroke-width="7"/><rect x="-480" y="-480" width="960" height="960" fill="none" stroke="url(#dBrass)" stroke-width="2"/>
    ${corner(1, 1)}${corner(-1, 1)}${corner(1, -1)}${corner(-1, -1)}
    ${circle(480, "#0f1113")}${ring(478, 338, "url(#dBrass)")}
    ${ring(472, 434, "#0f5a50")}${ring(429, 391, "#121417")}${ring(386, 346, "#f1e7cd")}
    <g data-p="months">${PLACES.map((m) => {
      const line = `<path d="${spokes(472, 434, [m.a - m.w / 2])}" stroke="url(#dRim)" stroke-width="3"/>`;
      if (m.w === WIDE) return line + arcText(m.name, 453, m.a, 27, { span: 13, more: 'fill="#f7ecc8"' });
      const [x, y] = stack(m.name);
      return `<path d="${sector(472, 434, m.a - NARROW / 2, m.a + NARROW / 2)}" fill="${m.name === "Calibration Day" ? "#b9261b" : "#f1e7cd"}"/>${line}<g fill="${m.name === "Calibration Day" ? "#fff" : "#17181b"}">${arcText(x, 461, m.a, 14.5, { span: 6 })}${arcText(y, 445, m.a, 14.5, { span: 6 })}</g>`;
    }).join("")}</g>
    <g data-p="rows">${["First week", "Second week", "Third week", "Fourth week", "no month"].map((w, i) => arcText(w, 410, i * 72, 26, { span: 36, more: `fill="${i === 4 ? "#ff8d6e" : "#f7ecc8"}"` })).join("")}<path d="${range(5, (i) => sector(425, 395, i * 72 + 35.4, i * 72 + 36.6)).join("")}" fill="#d9b35c"/></g>
    <g data-p="days">${WEEKDAYS.map((w, i) => arcText(w, 366, i * 36, 27, { span: 18, more: `fill="${i === 8 ? "#b9261b" : "#17181b"}"` })).join("")}${arcText("no weekday", 366, 324, 24, { span: 18, more: 'fill="#b9261b"' })}<path d="${spokes(386, 346, divisions(10).map((a) => a + 18))}" stroke="#b98a35" stroke-width="3"/></g>
    ${face(false)}${face(true)}
    ${dish(-C, -C, `${circle(66, "#16213d")}<path data-p="moon" fill="url(#dMoon)"/>${circle(66, "none", 'stroke="#d9b35c" stroke-width="2"')}`)}
    ${dish(C, -C, `<path d="${spokes(70, 60, divisions(72, (i) => i % 6))}" stroke="#f7ecc8" stroke-width="3"/>${range(4, (i) => { const [x, y] = at(46, i * 90); return text(i * 18, x, y, 24, "", 'fill="#f7ecc8"'); }).join("")}<g data-p="pulse"><path d="M-3 18L0 -66L3 18Z" fill="#ff6a45"/></g>${circle(6, "#d9b35c")}`)}
    ${dish(-C, C, `${text("year", 0, -34, 23, "", 'fill="#d9b35c"')}${text("", 0, 6, 42, "", 'data-p="year" fill="#f7ecc8"')}<path d="M-30 38H30M-20 46H20M-10 54H10" stroke="#d9b35c" stroke-width="3"/>`)}
    ${dish(C, C, `<path data-p="sign" transform="translate(0 -10)" stroke-width="9" fill="none" stroke-linecap="square" d=""/>${text("", 0, 38, 25, "", 'data-p="signText"')}`)}
    <g data-p="main"><path data-p="mainFill" d="M-13 60L-7 0L-13 -92L-24 -120L-13 -148L-6 -205L-3 -250L0 -318L3 -250L6 -205L13 -148L24 -120L13 -92L7 0L13 60L0 76Z" stroke="#d9b35c" stroke-width="2.5"/>${circle(12, "#d9b35c", "", [0, -120])}</g>
    <g data-p="minute"><path data-p="minuteFill" d="M-5 64L-3 -150L-10 -168L0 -250L10 -168L3 -150L5 64Z" stroke="#d9b35c" stroke-width="1.5"/></g>
    ${circle(40, "url(#dRim)", 'stroke="#0f1113" stroke-width="2"')}
    <g data-p="sun">${circle(33, "#f6b93b")}<path d="${spokes(33, 17, divisions(16))}" stroke="#7a3f0c" stroke-width="3"/>${circle(15, "#fff1bf", 'stroke="#7a3f0c" stroke-width="2"')}</g>
    <g data-p="crescent">${circle(33, "#16213d")}<path d="M9 -25A26 26 0 1 0 9 25A20 20 0 1 1 9 -25Z" fill="#eef2f4"/></g>
    <circle r="338" fill="url(#dGlass)"/>
    <g><path d="M-92 -478H92V-436H84V-392H76V-344H60L44 -330H-44L-60 -344H-76V-392H-84V-436H-92Z M-84 -470V-438H84V-470Z M-76 -427V-394H76V-427Z M-68 -384V-349H68V-384Z" fill-rule="evenodd" fill="url(#dBar)" stroke="#17181b" stroke-width="2"/>
      <rect x="-84" y="-470" width="168" height="32" fill="#0f5a50"/><rect x="-76" y="-427" width="152" height="33" fill="#121417"/><rect x="-68" y="-384" width="136" height="35" fill="#f1e7cd"/>
      ${text("", 0, -454, 29, "", 'data-p="lens0" fill="#fff6d6"')}${text("", 0, -410, 24, "", 'data-p="lens1" fill="#fff6d6"')}${text("", 0, -366, 29, "", 'data-p="lens2" fill="#17181b"')}
      <path d="M-10 -330H10L0 -316Z" fill="#b9261b"/></g>
  </g>`;

  const p = parts(svg);
  const turn = Object.fromEntries(["months", "rows", "days", "main", "minute", "pulse"].map((k) => [k, new Turner(p[k])]));
  let shown = "";

  return (s, ease) => {
    const place = PLACES.find((m) => m.name === (s.f.intercalary ?? MONTHS[s.f.month - 1].name));
    const row = s.f.weekOfMonth === null ? 4 : s.f.weekOfMonth - 1;
    const moving = [
      turn.months.to(-place.a, ease),
      turn.rows.to(-row * 72, ease),
      turn.days.to(-(s.weekday === -1 ? 9 : s.weekday) * 36, ease),
      turn.main.to(s.half * 360, ease),
      turn.minute.to(s.unit * 360, ease),
      turn.pulse.to(s.pulse * 360, ease),
    ].some(Boolean);
    const key = `${s.f.year}:${s.f.dayOfYear}:${s.f.name}:${s.f.rising}:${Math.round(s.moon.phase * 500)}`;
    if (key === shown) return moving;
    shown = key;
    put(p.moon, moonPath(s.moon.phase, 58), "d");
    put(p.year, String(s.f.year));
    put(p.year, s.f.year < -999 || s.f.year > 99999 ? "30" : "42", "font-size");
    put(p.lens0, s.f.intercalary ?? `${MONTHS[s.f.month - 1].name} ${s.f.dayOfMonth}`);
    put(p.lens0, String(p.lens0.textContent.length > 11 ? 22 : 28), "font-size");
    put(p.lens1, s.f.weekOfMonth === null ? "no month" : ["First", "Second", "Third", "Fourth"][row] + " week");
    put(p.lens2, s.f.weekday ?? "no weekday");
    put(p.lens2, s.f.weekday ? "28" : "24", "font-size");
    show(p.day, !s.night);
    show(p.night, s.night);
    show(p.sun, !s.night);
    show(p.crescent, s.night);
    const ink = s.night ? "#e6ebee" : "#17181b";
    range(s.night ? 6 : 12, (i) => {
      const k = s.night ? "w" : "h";
      const now = i === s.index;
      put(p[`${k}p${i}`], now ? (s.night ? "#dfe5e8" : "#17181b") : "none", "fill");
      put(p[`${k}${i}`], now ? (s.night ? "#101216" : "#ffe9a8") : ink, "fill");
    });
    for (const k of ["mainFill", "minuteFill"]) put(p[k], s.night ? "url(#dHandNight)" : "url(#dHand)", "fill");
    const colour = s.f.rising ? "#f7ecc8" : "#ff7a5e";
    put(p.sign, s.f.rising ? "M34 0H-30M-10 -20L-31 0L-10 20" : "M-34 0H30M10 -20L31 0L10 20", "d");
    put(p.sign, colour, "stroke");
    put(p.signText, s.f.rising ? "rising" : "falling");
    put(p.signText, colour, "fill");
    return moving;
  };
};
