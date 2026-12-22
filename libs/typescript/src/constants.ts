/** Moments in a pulse. */
export const MOMENTS_PER_PULSE = 12;
/** Pulses in a minute. */
export const PULSES_PER_MINUTE = 72;
/** Minutes in an hour, the unit of the day. */
export const MINUTES_PER_HOUR = 72;
/** Minutes in a watch, the unit of the night. */
export const MINUTES_PER_WATCH = 144;
/** Moments in a minute. */
export const MOMENTS_PER_MINUTE = MOMENTS_PER_PULSE * PULSES_PER_MINUTE;
/** Moments in a cycle: one day and one night, 26 Earth hours. */
export const MOMENTS_PER_CYCLE = 1_492_992;
/** Milliseconds in a cycle. */
export const MILLISECONDS_PER_CYCLE = 93_600_000;
/** The Harmonious Epoch, dawn on Yearsdawn Day of Year Zero, in Unix milliseconds. */
export const EPOCH_UNIX_MILLISECONDS = -252_815_036_127_000;
