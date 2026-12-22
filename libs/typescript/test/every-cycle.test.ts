import assert from "node:assert/strict";
import { it } from "node:test";
import { ImperialInstant, INTERCALARIES, WEEKDAYS, yearStart } from "../src/index.ts";

/** The dates of one year as `month/day` or an intercalary's name, written out from the specification's table. */
function layout(leap: boolean): string[] {
  const [yearsdawn, sparking1, sparking2, periast1, midyear, calibration, periast2, embers2, embers1, yearsend] =
    INTERCALARIES;
  const months = (first: number) =>
    Array.from({ length: 6 * 27 }, (_, day) => `${first + Math.floor(day / 27)}/${(day % 27) + 1}`);
  return [
    ...[yearsdawn, sparking1, sparking2],
    ...months(1),
    ...[periast1, midyear, ...(leap ? [calibration] : []), periast2],
    ...months(7),
    ...[embers2, embers1, yearsend],
  ];
}

it("consecutive cycles from year -100 to 9000 have consecutive dates", () => {
  const normal = layout(false);
  const leap = layout(true);
  assert.deepEqual([normal.length, leap.length], [333, 334]);

  let year = -100;
  let place = 0;
  let weekdays = 0;
  let instant = ImperialInstant.fromFields({ year, dayOfYear: 1 });
  while (year <= 9000) {
    const isLeap = year % 3 === 0 && year % 30 !== 0;
    const expected = (isLeap ? leap : normal)[place];
    const fields = instant.toFields();
    const date = fields.intercalary ?? `${fields.month}/${fields.dayOfMonth}`;
    const weekday = expected === "Calibration Day" ? null : WEEKDAYS[weekdays % 9];
    if (
      fields.year !== year ||
      fields.dayOfYear !== place + 1 ||
      date !== expected ||
      fields.weekday !== weekday ||
      !ImperialInstant.fromFields(fields).equals(instant)
    ) {
      assert.fail(`Expected ${year}, ${expected}, ${weekday}; got ${JSON.stringify(fields)}.`);
    }

    weekdays += weekday === null ? 0 : 1;
    place += 1;
    if (place === (isLeap ? 334 : 333)) {
      place = 0;
      year += 1;
    }
    instant = instant.addCycles(1);
  }
  assert.equal(instant.cycle, yearStart(9001));
});
