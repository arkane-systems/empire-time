import { MONTHS, WEEKDAYS } from "@arkane-systems/empire-time";
import type { ClockState } from "../state.ts";
import { range } from "./kit.ts";

// Where everything on the water garden stands, in degrees clockwise from the top. Each part starts at the foot of the
// dial and climbs to the top, so half-way through anything is always at the crown.
const FOOT = 180;

/** Degrees on the bezel for a cycle in no month. A cycle in a month has one degree: 12 × 27 + 9 × 4 = 360. */
const OUTSIDE = 4;
const MONTH = 27;

/** Where each month begins on the bezel. Three cycles come before the first month, and three more before the seventh. */
export const MONTH_STARTS: readonly number[] = MONTHS.map(
  (_, month) => FOOT + 3 * OUTSIDE + month * MONTH + (month < 6 ? 0 : 3 * OUTSIDE),
);

/** The season of each month, by its place in the library's list. The first month is in winter, and so is the last. */
export const MONTH_SEASONS: readonly number[] = MONTHS.map((_, month) => Math.floor(((month + 1) % 12) / 2));

/** The nine days outside the months that every year has, by their day of an ordinary year. */
const DAYS_OUTSIDE: readonly number[] = [1, 2, 3, 166, 167, 168, 331, 332, 333];

/** Where a day of an ordinary year stands on the bezel. */
const dayAngle = (day: number): number => {
  const outside = DAYS_OUTSIDE.filter((d) => d < day).length;
  const width = DAYS_OUTSIDE.includes(day) ? OUTSIDE : 1;
  return FOOT + outside * OUTSIDE + (day - 1 - outside) + width / 2;
};
export const JEWELS: readonly number[] = DAYS_OUTSIDE.map(dayAngle);
/** Calibration Day has no room of its own: its jewel stands between Midyear's Day and 2nd Periast. */
export const CALIBRATION_JEWEL = FOOT * 2 + OUTSIDE / 2;

/** The rings have a place for each weekday and each week of the month, and one more for the days that have neither. */
export const WEEKDAY_PLACES = WEEKDAYS.length + 1;
export const WEEK_PLACES = 5;

export interface Places {
  /** The lily, which points at the date and carries the window over the two rings. */
  readonly carriage: number;
  readonly weekdays: number;
  readonly weeks: number;
  readonly moon: number;
  readonly mainHand: number;
  readonly minuteHand: number;
  readonly pulseHand: number;
  /** Which of the nine jewels is lit, if any. */
  readonly jewel: number | null;
  readonly calibration: "absent" | "present" | "lit";
}

export const placesOf = ({ fields, leap, moon, half, unit, minute }: ClockState): Places => {
  const calibration = fields.intercalary === "Calibration Day";
  const day = leap && fields.dayOfYear > 168 ? fields.dayOfYear - 1 : fields.dayOfYear;
  const carriage = calibration ? CALIBRATION_JEWEL : dayAngle(day);
  const weekday = fields.weekday === null ? WEEKDAYS.length : WEEKDAYS.indexOf(fields.weekday);
  const week = fields.weekOfMonth === null ? WEEK_PLACES - 1 : fields.weekOfMonth - 1;
  const jewel = DAYS_OUTSIDE.indexOf(day);
  return {
    carriage,
    weekdays: carriage - (weekday * 360) / WEEKDAY_PLACES,
    weeks: carriage - (week * 360) / WEEK_PLACES,
    moon: FOOT + moon.phase * 360,
    mainHand: FOOT + half * 360,
    minuteHand: FOOT + unit * 360,
    pulseHand: FOOT + minute * 360,
    jewel: calibration || jewel === -1 ? null : jewel,
    calibration: calibration ? "lit" : leap ? "present" : "absent",
  };
};

/** The minutes at each eighth of the minute ring: up to the name of the hour, and down again. */
export const minuteNumbers = (night: boolean): number[] => range(8, (i) => (i <= 4 ? i : 8 - i) * (night ? 18 : 9));
