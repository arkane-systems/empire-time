import assert from "node:assert/strict";
import { test } from "node:test";
import {
  daysInYear,
  HOURS,
  ImperialInstant,
  INTERCALARIES,
  MONTHS,
  SEASONS,
  WATCHES,
  WEEKDAYS,
} from "@arkane-systems/empire-time";
import { mix, modulo } from "../src/faces/kit.ts";
import { skyColour } from "../src/faces/water-garden.ts";
import {
  CALIBRATION_JEWEL,
  JEWELS,
  MONTH_SEASONS,
  MONTH_STARTS,
  minuteNumbers,
  placesOf,
} from "../src/faces/water-garden-places.ts";
import { stateOf } from "../src/state.ts";

/** Reads a time off the clock, from its angles alone, as a reader would. */
const readFace = (state: ReturnType<typeof stateOf>) => {
  const places = placesOf(state);
  const names = state.night ? WATCHES : HOURS;
  const centre = state.night ? 72 : 36;
  const turned = (angle: number, count: number): number => (modulo(angle - 180, 360) / 360) * count;
  const elapsed = turned(places.minuteHand, centre * 2);
  const place = (ring: number, count: number): number =>
    Math.round((modulo(places.carriage - ring, 360) / 360) * count) % count;
  const month = MONTH_STARTS.findIndex((start) => modulo(places.carriage - start, 360) < 27);
  return {
    name: names[Math.floor(turned(places.mainHand, names.length) + 1e-9)]?.name,
    rising: elapsed < centre - 1e-6,
    minute: Math.round(elapsed < centre - 1e-6 ? elapsed : centre * 2 - elapsed),
    weekday: WEEKDAYS[place(places.weekdays, 10)] ?? null,
    week: [1, 2, 3, 4, null][place(places.weeks, 5)],
    month: month === -1 ? null : month + 1,
    day: month === -1 ? null : Math.floor(modulo(places.carriage - (MONTH_STARTS[month] ?? 0), 360)) + 1,
  };
};

test("the face reads the same as the library on every cycle of an ordinary year and a leap year", () => {
  for (const year of [8161, 8163]) {
    let previous = -1;
    for (let dayOfYear = 1; dayOfYear <= daysInYear(year); dayOfYear++) {
      for (const [names, centre] of [
        [HOURS, 36],
        [WATCHES, 72],
      ] as const) {
        const rising = dayOfYear % 2 === 0;
        const minute = ((dayOfYear * 7) % centre) + (rising ? 0 : 1);
        const token = names[(dayOfYear * 5) % names.length]?.token;
        const text = `${year}:${String(dayOfYear).padStart(3, "0")}:${token}${rising ? "+" : "-"}${String(minute).padStart(2, "0")}:00.0`;
        const state = stateOf(ImperialInstant.parseCompact(text));
        const { name, weekday, weekOfMonth, month, dayOfMonth } = state.fields;
        assert.deepEqual(
          readFace(state),
          { name, rising, minute, weekday, week: weekOfMonth, month, day: dayOfMonth },
          `at ${text}`,
        );
        if (centre === 36) {
          const climbed = modulo(placesOf(state).carriage - 180, 360);
          assert.ok(climbed > previous, `the lily goes backwards at ${text}`);
          previous = climbed;
        }
      }
    }
  }
});

test("each day outside the months has its own jewel, and the lily points at it", () => {
  const lit = new Set<number>();
  for (const intercalary of INTERCALARIES) {
    const places = placesOf(stateOf(ImperialInstant.parseLong(`8163, ${intercalary}, Courtly←3`)));
    if (intercalary === "Calibration Day") {
      assert.deepEqual([places.jewel, places.calibration, places.carriage], [null, "lit", CALIBRATION_JEWEL]);
    } else {
      assert.ok(places.jewel !== null);
      assert.equal(places.calibration, "present");
      assert.equal(places.carriage, JEWELS[places.jewel]);
      lit.add(places.jewel);
    }
  }
  assert.equal(lit.size, 9);
  const ordinary = placesOf(stateOf(ImperialInstant.parseLong("8161, Telenith 26, Courtly←3")));
  assert.deepEqual([ordinary.jewel, ordinary.calibration], [null, "absent"]);
});

test("dawn is at the foot, and noon, midnight, midsummer and the full moon are at the crown", () => {
  const at = (text: string) => placesOf(stateOf(ImperialInstant.parseLong(`8161, ${text}`)));
  assert.equal(at("Midyear's Day, Mistful←0").mainHand, 180);
  assert.equal(at("Midyear's Day, Interlude←0").mainHand, 360);
  assert.equal(at("Midyear's Day, Wineglass←0").mainHand, 180);
  assert.equal(at("Midyear's Day, Highnight←0").mainHand, 360);
  assert.equal(at("Midyear's Day, Mistful←0").carriage, 360);
  assert.equal(at("Midyear's Day, Mistful→36").minuteHand, 360);
  assert.equal(placesOf(stateOf(ImperialInstant.parseLong("0, Yearsend Day, Highnight←0"))).moon, 360);
});

test("the pulse hand goes round once a minute, moment by moment, and never backwards", () => {
  for (const arrow of ["←", "→"]) {
    const pulseHand = (time: string) =>
      placesOf(stateOf(ImperialInstant.parseLong(`8161, Telenith 26, Courtly${arrow}12:${time}`))).pulseHand - 180;
    assert.equal(pulseHand("00.0"), 0);
    assert.equal(pulseHand("18.0"), 90);
    assert.equal(pulseHand("36.6"), 182.5);
    assert.ok(Math.abs(pulseHand("71.B") - (360 * 863) / 864) < 1e-9);
  }
});

test("each month is coloured for its season", () => {
  MONTHS.forEach(({ name }, month) => {
    const { season } = ImperialInstant.parseLong(`8161, ${name} 1, Mistful←0`).toFields();
    assert.equal(SEASONS[MONTH_SEASONS[month] ?? -1]?.name, season, name);
  });
});

test("the minute ring is numbered up and down again, and doubled at night", () => {
  assert.deepEqual(minuteNumbers(false), [0, 9, 18, 27, 36, 27, 18, 9]);
  assert.deepEqual(minuteNumbers(true), [0, 18, 36, 54, 72, 54, 36, 18]);
});

test("the sky has a colour at every time and height, and changes without a jump", () => {
  const distance = (a: string, b: string): number =>
    Math.max(
      ...[1, 3, 5].map((i) =>
        Math.abs(Number.parseInt(a.slice(i, i + 2), 16) - Number.parseInt(b.slice(i, i + 2), 16)),
      ),
    );
  for (const y of [-200, -60, 0, 60, 112, 180]) {
    let previous = skyColour(1, y);
    for (let step = 0; step < 1872; step++) {
      const colour = skyColour(step / 1872, y);
      assert.match(colour, /^#[0-9a-f]{6}$/);
      assert.ok(distance(previous, colour) <= 3, `at ${step}, ${y}`);
      previous = colour;
    }
  }
  assert.equal(mix("#000000", "#ff8000", 0.5), "#804000");
});
