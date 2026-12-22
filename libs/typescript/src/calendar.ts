import { floorMod, requireInteger, requireSafeInteger } from "./integers.ts";
import { INTERCALARIES, type Intercalary, MONTHS, SEASONS, type SeasonName, WEEKDAYS, type Weekday } from "./names.ts";

/** A date in the Harmonious Calendar. Fields that a date does not have are `null`. */
export interface ImperialDate {
  /** The year. Year Zero exists, and earlier years are negative. */
  readonly year: number;
  /** Day of the year, from 1. */
  readonly dayOfYear: number;
  /** The month, 1 to 12, or `null` on an intercalary cycle. */
  readonly month: number | null;
  /** Day of the month, 1 to 27, or `null` on an intercalary cycle. */
  readonly dayOfMonth: number | null;
  /** The intercalary cycle's name, or `null` within a month. */
  readonly intercalary: Intercalary | null;
  /** The day of the week, or `null` on Calibration Day. */
  readonly weekday: Weekday | null;
  /** Week of the year, 1 to 37, or `null` on Calibration Day. */
  readonly weekOfYear: number | null;
  /** The calendar row within the month, 1 to 4, or `null` on an intercalary cycle. */
  readonly weekOfMonth: number | null;
  /** The season's name. */
  readonly season: SeasonName;
}

const DAYS_PER_WEEK = 9;
const DAYS_PER_MONTH = 27;
const CALIBRATION_DAY = 168;

/** Day of the year on which each intercalary falls in a leap year, in the order of `INTERCALARIES`. */
const INTERCALARY_DAYS = [1, 2, 3, 166, 167, 168, 169, 332, 333, 334];

/** Whether a year has a Calibration Day: when it is divisible by 3 but not by 30. */
export function isLeapYear(year: number): boolean {
  requireSafeInteger(year, "Year");
  return year % 3 === 0 && year % 30 !== 0;
}

/** Cycles in a year: 333, or 334 in a leap year. */
export function daysInYear(year: number): number {
  return isLeapYear(year) ? 334 : 333;
}

/** Cycles from the epoch to dawn on Yearsdawn Day of a year. */
export function yearStart(year: number): number {
  requireSafeInteger(year, "Year");
  const cycles = 333 * year + Math.floor((year - 1) / 3) - Math.floor((year - 1) / 30);
  return requireSafeInteger(cycles, "The start of the year, in cycles,");
}

/** The date of a cycle, counted from the epoch. */
export function dateOfCycle(cycle: number): ImperialDate {
  // The mean year is 333.3 cycles, so this is never more than a year out.
  let year = Math.floor((cycle * 10) / 3333);
  while (yearStart(year) > cycle) {
    year -= 1;
  }
  while (yearStart(year + 1) <= cycle) {
    year += 1;
  }
  return dateOfDay(year, cycle - yearStart(year) + 1);
}

/** The date of a day of the year, which must be in range. */
function dateOfDay(year: number, dayOfYear: number): ImperialDate {
  const leap = isLeapYear(year);
  // The same day's place in a leap year, where every intercalary has a place.
  const place = leap || dayOfYear < CALIBRATION_DAY ? dayOfYear : dayOfYear + 1;
  // Its place among the days that have a weekday. Calibration Day is not one of them.
  const weekPlace = place > CALIBRATION_DAY ? place - 2 : place - 1;
  const isCalibrationDay = place === CALIBRATION_DAY;

  const intercalary = INTERCALARIES[INTERCALARY_DAYS.indexOf(place)] ?? null;
  let month: number | null = null;
  let dayOfMonth: number | null = null;
  if (intercalary === null) {
    const secondHalf = place > CALIBRATION_DAY;
    const offset = place - (secondHalf ? 170 : 4);
    month = Math.floor(offset / DAYS_PER_MONTH) + (secondHalf ? 7 : 1);
    dayOfMonth = (offset % DAYS_PER_MONTH) + 1;
  }

  return {
    year,
    dayOfYear,
    month,
    dayOfMonth,
    intercalary,
    weekday: isCalibrationDay ? null : (WEEKDAYS[weekPlace % DAYS_PER_WEEK] ?? null),
    weekOfYear: isCalibrationDay ? null : Math.floor(weekPlace / DAYS_PER_WEEK) + 1,
    weekOfMonth:
      month === null || dayOfMonth === null
        ? null
        : Math.floor((dayOfMonth + (month <= 6 ? 2 : 5)) / DAYS_PER_WEEK) + 1,
    season: seasonOf(place, month),
  };
}

function seasonOf(place: number, month: number | null): SeasonName {
  if (month === null) {
    // The days around midyear are in summer, and those around the new year in winter.
    return place >= 166 && place <= 169 ? SEASONS[3].name : SEASONS[0].name;
  }
  // Winter is months 12 and 1, and each later season is the next two months.
  const season = SEASONS[Math.floor(floorMod(month, 12) / 2)];
  return (season ?? SEASONS[0]).name;
}

/** The ways to give a date: by day of the year, by month and day, or by the name of an intercalary cycle. */
export type ImperialDateInput =
  | { readonly year: number; readonly dayOfYear: number }
  | { readonly year: number; readonly month: number; readonly dayOfMonth: number }
  | { readonly year: number; readonly intercalary: Intercalary };

const DATE_FIELDS = [
  "dayOfYear",
  "month",
  "dayOfMonth",
  "intercalary",
  "weekday",
  "weekOfYear",
  "weekOfMonth",
  "season",
] as const;

/**
 * The cycle on which a date falls, counted from the epoch.
 *
 * Throws a `RangeError` if there is no such date, or if more is given than is needed and it does not agree.
 */
export function cycleOfDate(input: ImperialDateInput): number {
  const given: { readonly [K in keyof ImperialDate]?: ImperialDate[K] | undefined } = input;
  const year = requireSafeInteger(given.year, "Year");
  const dayOfYear = dayOfYearOf(year, given);
  const date = dateOfDay(year, dayOfYear);
  for (const field of DATE_FIELDS) {
    if (given[field] !== undefined && given[field] !== date[field]) {
      throw new RangeError(`The date's ${field} would be ${String(date[field])}, not ${String(given[field])}.`);
    }
  }
  return yearStart(year) + dayOfYear - 1;
}

function dayOfYearOf(
  year: number,
  given: { readonly [K in keyof ImperialDate]?: ImperialDate[K] | undefined },
): number {
  const leap = isLeapYear(year);
  if (given.dayOfYear !== undefined) {
    return requireInteger(given.dayOfYear, `Day of year ${year}`, 1, daysInYear(year));
  }
  if (given.month !== undefined && given.month !== null) {
    const month = requireInteger(given.month, "Month", 1, MONTHS.length);
    const dayOfMonth = requireInteger(given.dayOfMonth, "Day of the month", 1, DAYS_PER_MONTH);
    const before = month <= 6 ? 3 : leap ? 7 : 6;
    return before + (month - 1) * DAYS_PER_MONTH + dayOfMonth;
  }
  if (given.intercalary !== undefined && given.intercalary !== null) {
    const place = INTERCALARY_DAYS[INTERCALARIES.indexOf(given.intercalary)];
    if (place === undefined) {
      throw new RangeError(`There is no intercalary cycle called ${String(given.intercalary)}.`);
    }
    if (place === CALIBRATION_DAY && !leap) {
      throw new RangeError(`Year ${year} is not a leap year, so it has no Calibration Day.`);
    }
    return leap || place < CALIBRATION_DAY ? place : place - 1;
  }
  throw new RangeError("A date needs a day of the year, a month and day, or an intercalary cycle.");
}
