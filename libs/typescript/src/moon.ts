import { MOMENTS_PER_CYCLE } from "./constants.ts";
import { floorMod } from "./integers.ts";

/** Moments in a lunation of Seléne: 13.5 cycles. */
export const MOMENTS_PER_LUNATION = 13.5 * MOMENTS_PER_CYCLE;

/** The reference full moon, at midnight on the Darkest Night of Year Zero, in moments since the epoch. */
export const FULL_MOON_REFERENCE_MOMENTS = 332.75 * MOMENTS_PER_CYCLE;

/** The eight phases of the moon, in order from the new moon. */
export const MOON_PHASES = [
  "new",
  "waxing crescent",
  "first quarter",
  "waxing gibbous",
  "full",
  "waning gibbous",
  "last quarter",
  "waning crescent",
] as const;

export type MoonPhaseName = (typeof MOON_PHASES)[number];

/** Seléne's phase. This is a mean phase: the slight eccentricity of the orbit is ignored. */
export interface MoonPhase {
  /** The name of the phase, one of eight equal parts of the lunation, each centred on its phase. */
  readonly name: MoonPhaseName;
  /** Moments since the new moon. */
  readonly ageMoments: number;
  /** How far through the lunation, from 0 at the new moon, through 0.5 at the full moon, to just under 1. */
  readonly phase: number;
  /** The fraction of the disc that is lit, from 0 to 1. */
  readonly lit: number;
}

/** Seléne's phase, from moments since the epoch. */
export function moonPhaseOf(moments: number): MoonPhase {
  // Taking the remainder first keeps the sum exact at the ends of the range.
  const ageMoments = floorMod(
    floorMod(moments, MOMENTS_PER_LUNATION) - FULL_MOON_REFERENCE_MOMENTS + MOMENTS_PER_LUNATION / 2,
    MOMENTS_PER_LUNATION,
  );
  const phase = ageMoments / MOMENTS_PER_LUNATION;
  const index = Math.floor((ageMoments * 8 + MOMENTS_PER_LUNATION / 2) / MOMENTS_PER_LUNATION) % 8;
  return {
    name: MOON_PHASES[index] ?? "new",
    ageMoments,
    phase,
    lit: (1 - Math.cos(2 * Math.PI * phase)) / 2,
  };
}
