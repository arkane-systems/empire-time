import {
  HOURS,
  type ImperialFields,
  type ImperialInstant,
  isLeapYear,
  MOMENTS_PER_CYCLE,
  type MoonPhase,
  WATCHES,
} from "@arkane-systems/empire-time";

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
}

export const stateOf = (instant: ImperialInstant): ClockState => {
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
  };
};
