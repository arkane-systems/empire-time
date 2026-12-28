import assert from "node:assert/strict";
import { test } from "node:test";
import { HOURS, ImperialInstant, INTERCALARIES, MONTHS, WATCHES, WEEKDAYS } from "@arkane-systems/empire-time";
import { modulo } from "../src/faces/kit.ts";
import { skyOf } from "../src/faces/wireless.ts";
import { placesOf, ROCKET_ARC, SCALE, SKY_ARC, scaleOf } from "../src/faces/wireless-places.ts";
import { stateOf } from "../src/state.ts";
import { everyCycle, minuteFrom } from "./every-cycle.ts";

const at = (text: string) => placesOf(stateOf(ImperialInstant.parseLong(text)));

test("the face reads the same as the library on every cycle of an ordinary year and a leap year", () => {
  let read = 0;
  let previous = Number.NEGATIVE_INFINITY;
  for (const { text, state, rising, minute } of everyCycle()) {
    const places = placesOf(state);
    const names = state.night ? WATCHES : HOURS;
    const { fields } = state;
    // The date by the needle alone.
    const entry = SCALE.find(({ from, to }) => places.needle > from && places.needle < to);
    assert.ok(entry !== undefined, `the needle is off the scale at ${text}`);
    const day = entry.month ? Math.floor(((places.needle - entry.from) / (entry.to - entry.from)) * 27) + 1 : null;
    const monthName = fields.month === null ? null : MONTHS[fields.month - 1]?.name;
    assert.deepEqual(
      {
        name: names[Math.floor((places.mainHand / 360) * names.length + 1e-9)]?.name,
        ...minuteFrom((places.rocket / ROCKET_ARC + 1) / 2, state.night),
        noseUp: places.heading > 0,
        week: [1, 2, 3, 4, null][Math.round(modulo(-places.weeks, 360) / 72) % 5],
        weekday: WEEKDAYS[Math.round(modulo(-places.weekdays, 360) / 36) % 10] ?? null,
        entry: entry.name,
        day,
        date: places.date,
      },
      {
        name: fields.name,
        rising,
        minute,
        noseUp: rising,
        week: fields.weekOfMonth,
        weekday: fields.weekday,
        entry: fields.intercalary ?? monthName,
        day: fields.dayOfMonth,
        date: fields.intercalary ?? `${monthName} ${fields.dayOfMonth}`,
      },
      `at ${text}`,
    );
    if (!state.night) {
      assert.ok(fields.dayOfYear === 1 || places.needle > previous, `the needle goes backwards at ${text}`);
      previous = places.needle;
    }
    read++;
  }
  assert.equal(read, (333 + 334) * 2);
});

test("the scale is the whole of a leap year, end to end", () => {
  assert.deepEqual(
    SCALE.filter(({ month }) => !month).map(({ name }) => name),
    [...INTERCALARIES],
  );
  SCALE.forEach((entry, i) => {
    assert.ok(Math.abs(entry.to - (SCALE[i + 1]?.from ?? 434)) < 1e-9, entry.name);
  });
  assert.equal(SCALE[0]?.from, -434);
  assert.throws(() => scaleOf(335), RangeError);
  // An ordinary year passes over the step for Calibration Day.
  assert.equal(at("8161, 2nd Periast, Courtly←3").needle, at("8163, 2nd Periast, Courtly←3").needle);
});

test("the rocket climbs to the name of the hour, turns over and comes down", () => {
  const flight = (time: string) => {
    const { rocket, heading } = at(`8161, Telenith 26, ${time}`);
    return [Math.round(rocket * 1e6) / 1e6, heading];
  };
  assert.deepEqual(flight("Courtly←0"), [-ROCKET_ARC, 90]);
  assert.deepEqual(flight("Courtly→36"), [0, -90]);
  assert.deepEqual(flight("Highnight←36"), [-ROCKET_ARC / 2, 90]);
  assert.equal(at("8161, Telenith 26, Courtly→12:22.0").lamp, 22);
});

test("the sun and the moon are highest at noon and at midnight", () => {
  assert.equal(at("8161, Telenith 26, Mistful←0").sky, -SKY_ARC);
  assert.equal(at("8161, Telenith 26, Interlude←0").sky, 0);
  assert.equal(at("8161, Telenith 26, Wineglass←0").sky, -SKY_ARC);
  assert.equal(at("8161, Telenith 26, Highnight←0").sky, 0);
});

test("the sky has colours at every time, and changes without a jump", () => {
  const channels = (colour: string): number[] => [1, 3, 5].map((i) => Number.parseInt(colour.slice(i, i + 2), 16));
  let previous = skyOf(1);
  for (let step = 0; step < 1872; step++) {
    const sky = skyOf(step / 1872);
    for (const part of ["top", "low"] as const) {
      assert.match(sky[part], /^#[0-9a-f]{6}$/);
      const before = channels(previous[part]);
      assert.ok(
        channels(sky[part]).every((value, i) => Math.abs(value - (before[i] ?? 0)) <= 3),
        `at ${step}`,
      );
    }
    previous = sky;
  }
});
