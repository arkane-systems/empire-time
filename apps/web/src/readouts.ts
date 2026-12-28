import { formatTime, SEASONS } from "@arkane-systems/empire-time";
import type { ClockState } from "./state.ts";

export interface LocalFormats {
  readonly date: Intl.DateTimeFormat;
  readonly time: Intl.DateTimeFormat;
}

/**
 * The text of each readout, by the name of its place on the page. `local` writes the reader's own date and
 * time, each by itself.
 *
 * Moments are left out everywhere: they change too fast to read, and their digit is in base 12 where every other
 * number is in base 10.
 */
export const readouts = (state: ClockState, local: LocalFormats): Record<string, string> => {
  const { instant, fields, moon } = state;
  const long = instant.toLongString({ weekday: true, precision: "minute" });
  const season = SEASONS.find(({ name }) => name === fields.season);
  const week = fields.weekOfYear === null ? "in no week" : `week ${fields.weekOfYear} of the year`;
  return {
    time: formatTime(fields, { precision: "pulse" }),
    date: long.slice(0, long.lastIndexOf(", ")),
    season: `${fields.season}, the season of ${season?.element}; ${week}`,
    underside: formatTime(instant.toUndersideTime(), { precision: "pulse" }),
    weavetime: instant.toWeavetimeString(),
    compact: instant.toCompactString().replace(/\..$/, ""),
    localDate: local.date.format(instant.toDate()),
    localTime: local.time.format(instant.toDate()),
    moon: `${moon.name === "new" || moon.name === "full" ? `${moon.name} moon` : moon.name}, ${Math.round(moon.lit * 100)}% lit`,
  };
};
