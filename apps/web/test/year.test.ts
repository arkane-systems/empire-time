import assert from "node:assert/strict";
import { test } from "node:test";
import { daysInYear, ImperialInstant, INTERCALARIES, MONTHS, yearStart } from "@arkane-systems/empire-time";
import { describe, YEAR } from "../src/year.ts";

test("the year is listed in the order that a leap year runs", () => {
  const found: string[] = [];
  for (let cycle = 0; cycle < daysInYear(8163); cycle++) {
    const { month, intercalary } = ImperialInstant.fromMoments(0)
      .addCycles(yearStart(8163) + cycle)
      .toFields();
    const name = intercalary ?? MONTHS[(month ?? 0) - 1]?.name ?? "";
    if (found.at(-1) !== name) {
      found.push(name);
    }
  }
  assert.deepEqual(
    YEAR.map(({ name }) => name),
    found,
  );
  assert.equal(YEAR.length, MONTHS.length + INTERCALARIES.length);
});

test("a month is described with its meaning, and a day outside the months by name alone", () => {
  assert.deepEqual(
    [YEAR[0], YEAR[8]].map((entry) => entry && describe(entry)),
    ["Yearsdawn Day", "Telenith: “Flowering”"],
  );
});
