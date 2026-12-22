import { formatTime, SEASONS } from "@arkane-systems/empire-time";
import type { ClockState } from "./state.ts";

export interface ReadoutOptions {
  /** Whether to show moments, which change 16 times a second. */
  readonly moments: boolean;
  /** Writes the reader's own date and time. */
  readonly local: Intl.DateTimeFormat;
}

/** The text of each readout, by the name of its place on the page. */
export const readouts = (state: ClockState, { moments, local }: ReadoutOptions): Record<string, string> => {
  const { instant, fields, moon } = state;
  const time = formatTime(fields, { precision: moments ? "moment" : "pulse" });
  const long = instant.toLongString({ weekday: true, precision: "minute" });
  const season = SEASONS.find(({ name }) => name === fields.season);
  const week = fields.weekOfYear === null ? "in no week" : `week ${fields.weekOfYear} of the year`;
  return {
    time,
    date: long.slice(0, long.lastIndexOf(", ")),
    season: `${fields.season}, the season of ${season?.element}; ${week}`,
    underside: formatTime(instant.toUndersideTime(), { precision: "pulse" }),
    weavetime: instant.toWeavetimeString(),
    compact: instant.toCompactString().replace(/\..$/, ""),
    local: local.format(instant.toDate()),
    moon: `${moon.name === "new" || moon.name === "full" ? `${moon.name} moon` : moon.name}, ${Math.round(moon.lit * 100)}% lit`,
  };
};
