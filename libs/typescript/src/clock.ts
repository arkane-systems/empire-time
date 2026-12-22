import { MINUTES_PER_HOUR, MINUTES_PER_WATCH, MOMENTS_PER_MINUTE, MOMENTS_PER_PULSE } from "./constants.ts";
import { requireInteger } from "./integers.ts";
import { HOURS, type HourOrWatch, WATCHES } from "./names.ts";

/** A time of day. */
export interface ImperialTime {
  /** The hour of the day or watch of the night. */
  readonly name: HourOrWatch;
  /**
   * Whether the minutes are rising towards the centre of the hour or watch, or falling away from it.
   * Rising minutes count up and falling minutes count down.
   */
  readonly rising: boolean;
  /** The minute: 0 to 35 rising or 36 to 1 falling in an hour, and 0 to 71 or 72 to 1 in a watch. */
  readonly minute: number;
  /** The pulse, 0 to 71. It counts up, even in a falling minute. */
  readonly pulse: number;
  /** The moment, 0 to 11. It counts up, even in a falling minute. */
  readonly moment: number;
}

interface Division {
  readonly name: HourOrWatch;
  readonly start: number;
  readonly minutes: number;
}

const MOMENTS_PER_HOUR = MINUTES_PER_HOUR * MOMENTS_PER_MINUTE;
const MOMENTS_PER_WATCH = MINUTES_PER_WATCH * MOMENTS_PER_MINUTE;
const DUSK = HOURS.length * MOMENTS_PER_HOUR;

const HOUR_DIVISIONS: readonly Division[] = HOURS.map(({ name }, index) => ({
  name,
  start: index * MOMENTS_PER_HOUR,
  minutes: MINUTES_PER_HOUR,
}));
const WATCH_DIVISIONS: readonly Division[] = WATCHES.map(({ name }, index) => ({
  name,
  start: DUSK + index * MOMENTS_PER_WATCH,
  minutes: MINUTES_PER_WATCH,
}));

/** The time of day, from moments since dawn, which must be less than a cycle. */
export function timeOfMoments(moments: number): ImperialTime {
  const division =
    moments < DUSK
      ? HOUR_DIVISIONS[Math.floor(moments / MOMENTS_PER_HOUR)]
      : WATCH_DIVISIONS[Math.floor((moments - DUSK) / MOMENTS_PER_WATCH)];
  if (division === undefined) {
    throw new RangeError(`${moments} moments is not within a cycle.`);
  }
  const elapsed = moments - division.start;
  const elapsedMinutes = Math.floor(elapsed / MOMENTS_PER_MINUTE);
  const withinMinute = elapsed % MOMENTS_PER_MINUTE;
  const rising = elapsedMinutes < division.minutes / 2;
  return {
    name: division.name,
    rising,
    minute: rising ? elapsedMinutes : division.minutes - elapsedMinutes,
    pulse: Math.floor(withinMinute / MOMENTS_PER_PULSE),
    moment: withinMinute % MOMENTS_PER_PULSE,
  };
}

/** Moments from dawn to a time of day. Throws a `RangeError` if there is no such time. */
export function momentsOfTime(time: ImperialTime): number {
  const division = [...HOUR_DIVISIONS, ...WATCH_DIVISIONS].find(({ name }) => name === time.name);
  if (division === undefined) {
    throw new RangeError(`There is no hour or watch called ${String(time.name)}.`);
  }
  if (typeof time.rising !== "boolean") {
    throw new RangeError("A time must say whether its minutes are rising.");
  }
  const centre = division.minutes / 2;
  const elapsedMinutes = time.rising
    ? requireInteger(time.minute, `A rising minute of ${division.name}`, 0, centre - 1)
    : division.minutes - requireInteger(time.minute, `A falling minute of ${division.name}`, 1, centre);
  const pulse = requireInteger(time.pulse, "Pulse", 0, 71);
  const moment = requireInteger(time.moment, "Moment", 0, 11);
  return division.start + elapsedMinutes * MOMENTS_PER_MINUTE + pulse * MOMENTS_PER_PULSE + moment;
}
