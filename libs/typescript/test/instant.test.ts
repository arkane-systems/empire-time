import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EPOCH_UNIX_MILLISECONDS, type ImperialFieldsInput, ImperialInstant, MOMENTS_PER_CYCLE } from "../src/index.ts";

const midyear = ImperialInstant.fromFields({ year: 8161, intercalary: "Midyear's Day" });

/** Fields as untyped JavaScript might pass them. */
function build(fields: Record<string, unknown>): ImperialInstant {
  return ImperialInstant.fromFields(fields as unknown as ImperialFieldsInput);
}

describe("Date", () => {
  it("converts both ways", () => {
    const date = new Date("2026-12-25T15:04:33Z");
    assert.ok(ImperialInstant.fromDate(date).equals(midyear));
    assert.deepEqual(midyear.toDate(), date);
    assert.equal(new Date(EPOCH_UNIX_MILLISECONDS).toISOString(), "-006042-08-12T01:04:33.000Z");
  });

  it("converts the furthest dates it can hold", () => {
    for (const milliseconds of [-8.64e15, 8.64e15]) {
      const instant = ImperialInstant.fromDate(new Date(milliseconds));
      assert.ok(Math.abs(instant.toUnixMilliseconds() - milliseconds) < 63);
      const { year, dayOfYear } = instant.toFields();
      assert.equal(ImperialInstant.fromFields({ year, dayOfYear }).cycle, instant.cycle);
    }
  });

  it("fails clearly beyond them", () => {
    assert.throws(() => ImperialInstant.fromDate(new Date(Number.NaN)), RangeError);
    assert.throws(() => ImperialInstant.fromDate(new Date(8.64e15)).addCycles(1).toDate(), RangeError);
    assert.throws(() => ImperialInstant.fromDate(new Date(-8.64e15)).addCycles(-1).toDate(), RangeError);
  });

  it("reads the system clock", () => {
    const before = Date.now();
    const now = ImperialInstant.now().toUnixMilliseconds();
    assert.ok(now > before - 63 && now <= Date.now());
  });
});

describe("range", () => {
  it("takes only whole numbers that JavaScript holds exactly", () => {
    for (const value of [0.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53, -(2 ** 53), "0", 0n, null, undefined]) {
      assert.throws(() => ImperialInstant.fromMoments(value as number), RangeError);
      assert.throws(() => ImperialInstant.fromUnixMilliseconds(value as number), RangeError);
    }
  });

  it("has fields and a way back at its very ends", () => {
    assert.equal(ImperialInstant.MIN.moments, Number.MIN_SAFE_INTEGER);
    assert.equal(ImperialInstant.MAX.moments, Number.MAX_SAFE_INTEGER);
    for (const instant of [ImperialInstant.MIN, ImperialInstant.MAX]) {
      assert.ok(ImperialInstant.fromFields(instant.toFields()).equals(instant));
      assert.throws(() => instant.toUnixMilliseconds(), RangeError);
    }
  });

  it("fails rather than going past them", () => {
    const last = ImperialInstant.MAX;
    const first = ImperialInstant.MIN;
    assert.throws(() => last.addMoments(1), RangeError);
    assert.throws(() => first.addCycles(-1), RangeError);
    assert.throws(() => last.momentsSince(first), RangeError);
    assert.throws(() => build({ year: 20_000_000, dayOfYear: 1 }), RangeError);
    assert.throws(() => build({ year: Number.MAX_SAFE_INTEGER, dayOfYear: 1 }), RangeError);
  });

  it("has no negative zero", () => {
    assert.ok(Object.is(ImperialInstant.fromMoments(-0).moments, 0));
    assert.ok(Object.is(build({ year: -0, dayOfYear: 1 }).toFields().year, 0));
  });
});

describe("arithmetic", () => {
  it("adds and subtracts cycles, keeping the time of day", () => {
    const instant = build({
      year: 8163,
      dayOfYear: 167,
      name: "Restful",
      rising: false,
      minute: 72,
      pulse: 5,
      moment: 11,
    });
    const next = instant.addCycles(1).toFields();
    assert.equal(next.intercalary, "Calibration Day");
    assert.deepEqual([next.name, next.rising, next.minute, next.pulse, next.moment], ["Restful", false, 72, 5, 11]);
    assert.ok(instant.addCycles(-400).addCycles(400).equals(instant));
    assert.throws(() => instant.addCycles(0.5), RangeError);
  });

  it("finds the difference between instants", () => {
    const later = midyear.addCycles(2).addMoments(7);
    assert.equal(later.momentsSince(midyear), 2 * MOMENTS_PER_CYCLE + 7);
    assert.equal(midyear.momentsSince(later), -2 * MOMENTS_PER_CYCLE - 7);
  });

  it("orders instants", () => {
    const earlier = midyear.addMoments(-1);
    assert.ok(earlier < midyear);
    assert.deepEqual([midyear, earlier].sort(ImperialInstant.compare), [earlier, midyear]);
    assert.ok(!earlier.equals(midyear));
  });

  it("counts cycles before the epoch downwards", () => {
    assert.equal(ImperialInstant.fromMoments(-1).cycle, -1);
    assert.equal(ImperialInstant.fromMoments(-MOMENTS_PER_CYCLE).cycle, -1);
    assert.equal(ImperialInstant.fromMoments(-MOMENTS_PER_CYCLE - 1).cycle, -2);
  });
});

describe("construction", () => {
  it("means dawn when no time is given", () => {
    assert.equal(midyear.moments % MOMENTS_PER_CYCLE, 0);
  });

  it("refuses fields that do not agree", () => {
    const fields = midyear.toFields();
    for (const wrong of [
      { weekday: "Nyxis" },
      { weekday: null },
      { month: 6 },
      { intercalary: null },
      { intercalary: "1st Periast" },
      { weekOfYear: 18 },
      { weekOfMonth: 1 },
      { season: "Leirhas" },
    ]) {
      assert.throws(() => build({ ...fields, ...wrong }), RangeError, JSON.stringify(wrong));
    }
  });

  it("refuses incomplete or unknown fields", () => {
    const date = { year: 8161, dayOfYear: 1 };
    for (const fields of [
      { year: 8161 },
      { dayOfYear: 1 },
      { year: 8161, month: 6 },
      { year: 8161, dayOfMonth: 6 },
      { year: 8161, intercalary: "Christmas Day" },
      { year: "8161", dayOfYear: 1 },
      { year: 8161, dayOfYear: 1.5 },
      { ...date, name: "Noon", rising: true, minute: 0, pulse: 0, moment: 0 },
      { ...date, name: "Mistful" },
      { ...date, name: "Mistful", minute: 1, pulse: 0, moment: 0 },
      { ...date, minute: 1 },
    ]) {
      assert.throws(() => build(fields), RangeError, JSON.stringify(fields));
    }
  });
});
