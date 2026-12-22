import { MINUTES_PER_HOUR, MINUTES_PER_WATCH, MOMENTS_PER_MINUTE, MOMENTS_PER_PULSE } from "./constants.ts";
import { requireInteger } from "./integers.ts";
import { HOURS, type HourName, WATCHES, type WatchName } from "./names.ts";

/** A time of day. */
export interface ImperialTime {
  /** The hour of the day or watch of the night. */
  readonly name: HourName | WatchName;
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

interface Segment {
  readonly name: HourName | WatchName;
  readonly start: number;
  readonly minutes: number;
}

const MOMENTS_PER_HOUR = MINUTES_PER_HOUR * MOMENTS_PER_MINUTE;
const MOMENTS_PER_WATCH = MINUTES_PER_WATCH * MOMENTS_PER_MINUTE;
const DUSK = HOURS.length * MOMENTS_PER_HOUR;

const HOUR_SEGMENTS: readonly Segment[] = HOURS.map(({ name }, index) => ({
  name,
  start: index * MOMENTS_PER_HOUR,
  minutes: MINUTES_PER_HOUR,
}));
const WATCH_SEGMENTS: readonly Segment[] = WATCHES.map(({ name }, index) => ({
  name,
  start: DUSK + index * MOMENTS_PER_WATCH,
  minutes: MINUTES_PER_WATCH,
}));

/** The time of day, from moments since dawn, which must be less than a cycle. */
export function timeOfMoments(moments: number): ImperialTime {
  const segment =
    moments < DUSK
      ? HOUR_SEGMENTS[Math.floor(moments / MOMENTS_PER_HOUR)]
      : WATCH_SEGMENTS[Math.floor((moments - DUSK) / MOMENTS_PER_WATCH)];
  if (segment === undefined) {
    throw new RangeError(`${moments} moments is not within a cycle.`);
  }
  const elapsed = moments - segment.start;
  const elapsedMinutes = Math.floor(elapsed / MOMENTS_PER_MINUTE);
  const withinMinute = elapsed % MOMENTS_PER_MINUTE;
  const rising = elapsedMinutes < segment.minutes / 2;
  return {
    name: segment.name,
    rising,
    minute: rising ? elapsedMinutes : segment.minutes - elapsedMinutes,
    pulse: Math.floor(withinMinute / MOMENTS_PER_PULSE),
    moment: withinMinute % MOMENTS_PER_PULSE,
  };
}

/** Moments from dawn to a time of day. Throws a `RangeError` if there is no such time. */
export function momentsOfTime(time: ImperialTime): number {
  const segment = [...HOUR_SEGMENTS, ...WATCH_SEGMENTS].find(({ name }) => name === time.name);
  if (segment === undefined) {
    throw new RangeError(`There is no hour or watch called ${String(time.name)}.`);
  }
  if (typeof time.rising !== "boolean") {
    throw new RangeError("A time must say whether its minutes are rising.");
  }
  const centre = segment.minutes / 2;
  const elapsedMinutes = time.rising
    ? requireInteger(time.minute, `A rising minute of ${segment.name}`, 0, centre - 1)
    : segment.minutes - requireInteger(time.minute, `A falling minute of ${segment.name}`, 1, centre);
  const pulse = requireInteger(time.pulse, "Pulse", 0, 71);
  const moment = requireInteger(time.moment, "Moment", 0, 11);
  return segment.start + elapsedMinutes * MOMENTS_PER_MINUTE + pulse * MOMENTS_PER_PULSE + moment;
}
