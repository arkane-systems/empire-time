import { daysInYear, HOURS, ImperialInstant, WATCHES } from "@arkane-systems/empire-time";
import { type ClockState, stateOf } from "../src/state.ts";

export interface Moment {
  readonly text: string;
  readonly state: ClockState;
  readonly rising: boolean;
  readonly minute: number;
}

/**
 * A time by day and a time by night on every cycle of an ordinary year and a leap year. Hours and minutes differ from
 * one cycle to the next, and minutes rise on even days and fall on odd ones.
 */
export function* everyCycle(): Generator<Moment> {
  for (const year of [8161, 8163]) {
    for (let dayOfYear = 1; dayOfYear <= daysInYear(year); dayOfYear++) {
      for (const [names, centre] of [
        [HOURS, 36],
        [WATCHES, 72],
      ] as const) {
        const rising = dayOfYear % 2 === 0;
        const minute = ((dayOfYear * 7) % centre) + (rising ? 0 : 1);
        const token = names[(dayOfYear * 5) % names.length]?.token;
        const text = `${year}:${String(dayOfYear).padStart(3, "0")}:${token}${rising ? "+" : "-"}${String(minute).padStart(2, "0")}:00.0`;
        yield { text, state: stateOf(ImperialInstant.parseCompact(text)), rising, minute };
      }
    }
  }
}

/** The minute and its direction, from how far through the hour or watch something shows. */
export const minuteFrom = (unit: number, night: boolean): { rising: boolean; minute: number } => {
  const centre = night ? 72 : 36;
  const elapsed = unit * centre * 2;
  const rising = elapsed < centre - 1e-6;
  return { rising, minute: Math.round(rising ? elapsed : centre * 2 - elapsed) };
};
