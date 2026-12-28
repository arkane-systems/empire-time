import assert from "node:assert/strict";
import { test } from "node:test";
import { HOURS, ImperialInstant, INTERCALARIES, MONTHS, WATCHES } from "@arkane-systems/empire-time";
import { modulo } from "../src/faces/kit.ts";
import {
  NO_MONTH,
  NO_WEEKDAY,
  placesOf,
  WEEK_NAMES,
  WEEKDAY_NAMES,
  YEAR_PLACES,
} from "../src/faces/lift-lobby-places.ts";
import { stateOf } from "../src/state.ts";
import { everyCycle, minuteFrom } from "./every-cycle.ts";

const at = (text: string) => placesOf(stateOf(ImperialInstant.parseLong(text)));

test("the face reads the same as the library on every cycle of an ordinary year and a leap year", () => {
  let read = 0;
  for (const { text, state, rising, minute } of everyCycle()) {
    const places = placesOf(state);
    const names = state.night ? WATCHES : HOURS;
    // What has been turned to stand under the index, which is at the top.
    const under = modulo(-places.months, 360);
    const date = YEAR_PLACES.find(({ angle, width }) => Math.abs(angle - under) < width / 2)?.name;
    const week = WEEK_NAMES[Math.round(modulo(-places.weeks, 360) / 72) % 5];
    const weekday = WEEKDAY_NAMES[Math.round(modulo(-places.weekdays, 360) / 36) % 10];
    const { fields } = state;
    const month = fields.month === null ? null : MONTHS[fields.month - 1]?.name;
    const weekNames = ["First week", "Second week", "Third week", "Fourth week"];
    assert.deepEqual(
      {
        name: names[Math.floor((places.mainHand / 360) * names.length + 1e-9)]?.name,
        ...minuteFrom(places.minuteHand / 360, state.night),
        date,
        lines: [...places.lines],
      },
      {
        name: fields.name,
        rising,
        minute,
        date: fields.intercalary ?? month,
        lines: [
          fields.intercalary ?? `${month} ${fields.dayOfMonth}`,
          fields.weekOfMonth === null ? "no month" : weekNames[fields.weekOfMonth - 1],
          fields.weekday ?? "no weekday",
        ],
      },
      `at ${text}`,
    );
    // The index must agree with the rings behind it.
    assert.deepEqual([week, weekday], places.lines.slice(1), `at ${text}`);
    read++;
  }
  assert.equal(read, (333 + 334) * 2);
});

test("the month ring has a place for the whole of a leap year, and closes", () => {
  assert.equal(YEAR_PLACES.length, 22);
  // Each place begins where the last one ended, and is turned to the index by its middle.
  let end = 0;
  for (const { name, width, angle } of YEAR_PLACES) {
    assert.ok(Math.abs(angle - width / 2 - end) < 1e-9, name);
    end = angle + width / 2;
  }
  assert.ok(Math.abs(end - 360) < 1e-9);
  for (const name of INTERCALARIES) {
    assert.ok(YEAR_PLACES.some((place) => place.name === name));
  }
  assert.deepEqual(at("8163, Calibration Day, Courtly←3").lines, ["Calibration Day", NO_MONTH, NO_WEEKDAY]);
  assert.deepEqual(at("8163, Midyear's Day, Courtly←3").lines.slice(1), [NO_MONTH, "Fyrmis"]);
});

test("dawn and dusk are at the top, and noon and midnight at the foot", () => {
  assert.equal(at("8161, Telenith 26, Mistful←0").mainHand, 0);
  assert.equal(at("8161, Telenith 26, Interlude←0").mainHand, 180);
  assert.equal(at("8161, Telenith 26, Wineglass←0").mainHand, 0);
  assert.equal(at("8161, Telenith 26, Highnight←0").mainHand, 180);
  assert.equal(at("8161, Telenith 26, Courtly→36").minuteHand, 180);
  assert.equal(at("8161, Telenith 26, Courtly→12:18.0").pulseHand, 90);
});
