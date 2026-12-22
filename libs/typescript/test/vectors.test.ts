import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  daysInYear,
  EPOCH_UNIX_MILLISECONDS,
  HOURS,
  type ImperialFieldsInput,
  ImperialInstant,
  INTERCALARIES,
  isLeapYear,
  MILLISECONDS_PER_CYCLE,
  MOMENTS_PER_CYCLE,
  MONTHS,
  SEASONS,
  WATCHES,
  WEEKDAYS,
  yearStart,
} from "../src/index.ts";
import { type ExpectedInstant, toCamelCase, vectors } from "./vectors.ts";

/** The calendar and time fields of an expected result, named as `toFields` names them. */
function expectedFields(expected: ExpectedInstant) {
  return toCamelCase({
    year: expected.year,
    day_of_year: expected.day_of_year,
    month: expected.month,
    day_of_month: expected.day_of_month,
    intercalary: expected.intercalary,
    weekday: expected.weekday,
    week_of_year: expected.week_of_year,
    week_of_month: expected.week_of_month,
    season: expected.season,
    name: expected.name,
    rising: expected.rising,
    minute: expected.minute,
    pulse: expected.pulse,
    moment: expected.moment,
  });
}

describe("fixed values", () => {
  it("has the constants", () => {
    assert.equal(EPOCH_UNIX_MILLISECONDS, vectors.constants.epoch_unix_ms);
    assert.equal(MILLISECONDS_PER_CYCLE, vectors.constants.cycle_ms);
    assert.equal(MOMENTS_PER_CYCLE, vectors.constants.moments_per_cycle);
  });

  it("has every name, in order", () => {
    assert.deepEqual(
      MONTHS.map(({ name }) => name),
      vectors.names.months,
    );
    assert.deepEqual(
      MONTHS.map(({ meaning }) => meaning),
      vectors.names.month_meanings,
    );
    assert.deepEqual(WEEKDAYS, vectors.names.weekdays);
    assert.deepEqual(INTERCALARIES, vectors.names.intercalaries);
    assert.deepEqual(HOURS, vectors.names.hours);
    assert.deepEqual(WATCHES, vectors.names.watches);
    assert.deepEqual(SEASONS, vectors.names.seasons);
  });
});

describe("years", () => {
  for (const [year, start] of Object.entries(vectors.year_starts)) {
    it(`year ${year} starts ${start} cycles from the epoch`, () => {
      assert.equal(yearStart(Number(year)), start);
    });
  }

  for (const [year, leap] of Object.entries(vectors.leap_years)) {
    it(`year ${year} ${leap ? "is" : "is not"} a leap year`, () => {
      assert.equal(isLeapYear(Number(year)), leap);
      assert.equal(daysInYear(Number(year)), leap ? 334 : 333);
    });
  }
});

describe("instants", () => {
  assert.ok(vectors.instants.length > 0);
  for (const { label, unix_ms, expected } of vectors.instants) {
    it(label, () => {
      const instant = ImperialInstant.fromUnixMilliseconds(unix_ms);
      const fields = instant.toFields();
      assert.equal(instant.moments, expected.moments);
      assert.deepEqual(fields, expectedFields(expected));

      // Back to Earth time: the first millisecond inside the same moment.
      const back = instant.toUnixMilliseconds();
      assert.ok(back <= unix_ms && unix_ms - back < 63, `${back} is not just before ${unix_ms}`);
      assert.ok(ImperialInstant.fromUnixMilliseconds(back).equals(instant));
      assert.ok(!ImperialInstant.fromUnixMilliseconds(back - 1).equals(instant));

      // Back from fields: all of them, then the fewest that will do.
      const { year, dayOfYear, month, dayOfMonth, intercalary, name, rising, minute, pulse, moment } = fields;
      const time = { name, rising, minute, pulse, moment };
      assert.ok(ImperialInstant.fromFields(fields).equals(instant));
      assert.ok(ImperialInstant.fromFields({ year, dayOfYear, ...time }).equals(instant));
      const date = intercalary === null ? { year, month, dayOfMonth } : { year, intercalary };
      assert.ok(ImperialInstant.fromFields({ ...date, ...time } as ImperialFieldsInput).equals(instant));
    });
  }
});

describe("fields that make no instant", () => {
  assert.ok(vectors.invalid_fields.length > 0);
  for (const { label, fields } of vectors.invalid_fields) {
    it(label, () => {
      assert.throws(() => ImperialInstant.fromFields(toCamelCase(fields) as ImperialFieldsInput), RangeError);
    });
  }
});
