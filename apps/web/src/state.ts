import {
  EPOCH_UNIX_MILLISECONDS,
  HOURS,
  type ImperialFields,
  ImperialInstant,
  isLeapYear,
  MILLISECONDS_PER_CYCLE,
  MOMENTS_PER_CYCLE,
  MOMENTS_PER_PULSE,
  type MoonPhase,
  WATCHES,
} from "@arkane-systems/empire-time";

/** The time as the weavetime face needs it. */
export interface WeaveState {
  /** Whole pulses since the epoch, and the part of the next one that has passed. */
  readonly pulses: number;
  readonly part: number;
  /** The last three groups of weavetime. The first is only ever a figure. */
  readonly mega: number;
  readonly kilo: number;
  readonly pulse: number;
}

/** What the page shows, worked out once from an instant. */
export interface ClockState {
  readonly instant: ImperialInstant;
  readonly fields: ImperialFields;
  readonly moon: MoonPhase;
  /** Whether the year has a Calibration Day. */
  readonly leap: boolean;
  readonly night: boolean;
  /** How far through the cycle, from 0 at dawn, through 0.5 at dusk, to just under 1. */
  readonly cycle: number;
  /** How far through the day, or the night. */
  readonly half: number;
  /** Which hour of the day, or watch of the night, from 0. */
  readonly index: number;
  /** How far through that hour or watch. */
  readonly unit: number;
  /** How far through the minute. */
  readonly minute: number;
  readonly weave: WeaveState;
}

const weaveOf = (moments: number): WeaveState => {
  const pulses = Math.floor(moments / MOMENTS_PER_PULSE);
  const group = (size: number): number => {
    const passed = Math.floor(pulses / size);
    return passed - Math.floor(passed / 1728) * 1728;
  };
  return {
    pulses,
    part: moments / MOMENTS_PER_PULSE - pulses,
    mega: group(1728 ** 2),
    kilo: group(1728),
    pulse: group(1),
  };
};

/** The state at an instant. `since` is the part of the next moment that has passed, for whatever moves more smoothly than that. */
export const stateOf = (instant: ImperialInstant, since = 0): ClockState => {
  const fields = instant.toFields();
  const cycle = (instant.moments - instant.cycle * MOMENTS_PER_CYCLE) / MOMENTS_PER_CYCLE;
  const night = cycle >= 0.5;
  const half = (night ? cycle - 0.5 : cycle) * 2;
  const units = half * (night ? WATCHES : HOURS).length;
  const index = Math.floor(units);
  return {
    instant,
    fields,
    moon: instant.toMoonPhase(),
    leap: isLeapYear(fields.year),
    night,
    cycle,
    half,
    index,
    unit: units - index,
    minute: (fields.pulse + fields.moment / 12) / 72,
    weave: weaveOf(instant.moments + since),
  };
};

/** The state at an Earth time, to the millisecond. */
export const stateAt = (milliseconds: number): ClockState => {
  const instant = ImperialInstant.fromUnixMilliseconds(milliseconds);
  const within = milliseconds - EPOCH_UNIX_MILLISECONDS - instant.cycle * MILLISECONDS_PER_CYCLE;
  const moments = (within * MOMENTS_PER_CYCLE) / MILLISECONDS_PER_CYCLE;
  // A thousandth short of a whole one at most, so that adding it can never reach the next moment.
  return stateOf(instant, Math.min(0.999, moments - Math.floor(moments)));
};
