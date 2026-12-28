import { MONTHS, WEEKDAYS } from "@arkane-systems/empire-time";
import type { ClockState } from "../state.ts";
import { YEAR } from "../year.ts";
import { dateName, WEEK_PLACES, WEEKDAY_PLACES, weekdayPlace, weekPlace } from "./shared-places.ts";

// Where everything in the lift lobby stands, in degrees clockwise from the top. The hands start there at dawn and at
// dusk, and the three rings turn behind an index that is fixed there.

/** Degrees on the month ring for a day outside the months, and for a month. 10 × 8.4 + 12 × 23 = 360. */
export const NARROW = 8.4;
const WIDE = 23;

export interface YearPlace {
  readonly name: string;
  readonly width: number;
  /** The middle of its place, when the ring has not been turned. */
  readonly angle: number;
}
/** The month ring in order. Calibration Day always has a place, which ordinary years pass over. */
export const YEAR_PLACES: readonly YearPlace[] = YEAR.map(({ name, meaning }, i) => {
  const widthOf = (month: boolean): number => (month ? WIDE : NARROW);
  const before = YEAR.slice(0, i).reduce((sum, entry) => sum + widthOf(entry.meaning !== null), 0);
  const width = widthOf(meaning !== null);
  return { name, width, angle: before + width / 2 };
});

export const NO_MONTH = "no month";
export const NO_WEEKDAY = "no weekday";
const MONTH_NAMES = MONTHS.map(({ name }) => name);
export const WEEK_NAMES: readonly string[] = ["First week", "Second week", "Third week", "Fourth week", NO_MONTH];
export const WEEKDAY_NAMES: readonly string[] = [...WEEKDAYS, NO_WEEKDAY];

export interface Places {
  readonly months: number;
  readonly weeks: number;
  readonly weekdays: number;
  readonly mainHand: number;
  readonly minuteHand: number;
  readonly pulseHand: number;
  /** The three lines in the index: the date, the week and the weekday. */
  readonly lines: readonly [date: string, week: string, weekday: string];
}

export const placesOf = ({ fields, half, unit, minute }: ClockState): Places => {
  const name = fields.intercalary ?? MONTH_NAMES[(fields.month ?? 1) - 1];
  const place = YEAR_PLACES.find((each) => each.name === name);
  if (place === undefined) {
    throw new Error(`The month ring has no place for ${name}.`);
  }
  const [week, weekday] = [weekPlace(fields), weekdayPlace(fields)];
  return {
    months: -place.angle,
    weeks: (-week * 360) / WEEK_PLACES,
    weekdays: (-weekday * 360) / WEEKDAY_PLACES,
    mainHand: half * 360,
    minuteHand: unit * 360,
    pulseHand: minute * 360,
    lines: [dateName(fields, MONTH_NAMES), WEEK_NAMES[week] ?? NO_MONTH, WEEKDAY_NAMES[weekday] ?? NO_WEEKDAY],
  };
};
