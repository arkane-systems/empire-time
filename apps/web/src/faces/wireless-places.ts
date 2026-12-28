import { MONTHS } from "@arkane-systems/empire-time";
import type { ClockState } from "../state.ts";
import { YEAR } from "../year.ts";
import { dateName, WEEK_PLACES, WEEKDAY_PLACES, weekdayPlace, weekPlace } from "./shared-places.ts";

// Where everything on the wireless stands. Turning parts are in degrees clockwise from the top; the scale of the year
// is a straight line, measured from the middle.

/** How far to each side the rocket flies, and the sun or moon. */
export const ROCKET_ARC = 78;
export const SKY_ARC = 96;

/** The scale has a step for every day of a leap year. The ten days outside the months have wider ones. */
const SCALE_START = -434;
const OUTSIDE_STEP = 13;
const MONTH_STEP = 738 / 324;
export const CALIBRATION = 168;

export interface ScaleEntry {
  readonly name: string;
  readonly month: boolean;
  /** Its first day, of a leap year. */
  readonly day: number;
  readonly from: number;
  readonly to: number;
}
/** The months and the days outside them, in the order they stand on the scale. */
export const SCALE: readonly ScaleEntry[] = YEAR.map(({ name, meaning }, i) => {
  const before = YEAR.slice(0, i);
  const months = before.filter((entry) => entry.meaning !== null).length;
  const outside = before.length - months;
  const from = SCALE_START + months * 27 * MONTH_STEP + outside * OUTSIDE_STEP;
  const month = meaning !== null;
  return { name, month, day: months * 27 + outside + 1, from, to: from + (month ? 27 * MONTH_STEP : OUTSIDE_STEP) };
});

/** The middle of a day's step on the scale. The day is counted as in a leap year. */
export const scaleOf = (day: number): number => {
  const entry = SCALE.find((each) => day < each.day + (each.month ? 27 : 1));
  if (entry === undefined) {
    throw new RangeError(`The scale has no day ${day}.`);
  }
  const step = entry.month ? MONTH_STEP : OUTSIDE_STEP;
  return entry.from + (day - entry.day + 0.5) * step;
};

const MONTH_NAMES = MONTHS.map(({ name }) => name);

export interface Places {
  readonly weekdays: number;
  readonly weeks: number;
  /** The marker on the ring of hours or watches. */
  readonly mainHand: number;
  /** Where the rocket is between its two pads, and which way up it flies: tail first as it comes down. */
  readonly rocket: number;
  readonly heading: number;
  readonly sky: number;
  /** The needle on the scale of the year. */
  readonly needle: number;
  /** The lamp that has just been lit, which is the pulse. */
  readonly lamp: number;
  readonly date: string;
}

export const placesOf = ({ fields, leap, half, unit }: ClockState): Places => ({
  weekdays: (-weekdayPlace(fields) * 360) / WEEKDAY_PLACES,
  weeks: (-weekPlace(fields) * 360) / WEEK_PLACES,
  mainHand: half * 360,
  rocket: (unit * 2 - 1) * ROCKET_ARC,
  heading: fields.rising ? 90 : -90,
  sky: (half * 2 - 1) * SKY_ARC,
  // In an ordinary year the step for Calibration Day is passed over.
  needle: scaleOf(!leap && fields.dayOfYear >= CALIBRATION ? fields.dayOfYear + 1 : fields.dayOfYear),
  lamp: fields.pulse,
  date: dateName(fields, MONTH_NAMES),
});
