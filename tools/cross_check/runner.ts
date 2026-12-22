// Answers cross_check.py's cases with the TypeScript library.

import { readFileSync } from "node:fs";
import { formatTime, ImperialInstant } from "../../libs/typescript/src/index.ts";

type Case =
  | { readonly moments: number }
  | { readonly unix_ms: number }
  | { readonly form: "long" | "compact" | "weavetime"; readonly text: string };

const PARSERS = {
  long: ImperialInstant.parseLong,
  compact: ImperialInstant.parseCompact,
  weavetime: ImperialInstant.parseWeavetime,
};

/** Unix milliseconds, or null where a number cannot hold them exactly. */
function unixMilliseconds(instant: ImperialInstant): number | null {
  try {
    const milliseconds = instant.toUnixMilliseconds();
    return Math.abs(milliseconds) <= Number.MAX_SAFE_INTEGER - 252_815_036_127_000 ? milliseconds : null;
  } catch (error) {
    if (error instanceof RangeError) {
      return null;
    }
    throw error;
  }
}

/** Everything about an instant, named as in the test vectors. */
function describe(instant: ImperialInstant) {
  const fields = instant.toFields();
  const moon = instant.toMoonPhase();
  return {
    moments: instant.moments,
    unix_ms: unixMilliseconds(instant),
    year: fields.year,
    day_of_year: fields.dayOfYear,
    month: fields.month,
    day_of_month: fields.dayOfMonth,
    intercalary: fields.intercalary,
    weekday: fields.weekday,
    week_of_year: fields.weekOfYear,
    week_of_month: fields.weekOfMonth,
    season: fields.season,
    name: fields.name,
    rising: fields.rising,
    minute: fields.minute,
    pulse: fields.pulse,
    moment: fields.moment,
    long: instant.toLongString({ weekday: true, momentDigits: "turned" }),
    long_minute: instant.toLongString({ precision: "minute" }),
    compact: instant.toCompactString(),
    compact_ascii: instant.toCompactString({ arrows: "ascii" }),
    weavetime: instant.toWeavetimeString(),
    weavetime_padded: instant.toWeavetimeString({ padded: true }),
    underside_time: formatTime(instant.toUndersideTime()),
    moon_age_moments: moon.ageMoments,
    moon_phase: moon.name,
    moon_lit: moon.lit,
  };
}

function answer(given: Case): unknown {
  if ("moments" in given) {
    return describe(ImperialInstant.fromMoments(given.moments));
  }
  if ("unix_ms" in given) {
    return ImperialInstant.fromUnixMilliseconds(given.unix_ms).moments;
  }
  try {
    return PARSERS[given.form](given.text).moments;
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof RangeError) {
      return null;
    }
    throw error;
  }
}

const lines = readFileSync(0, "utf8").trimEnd().split("\n");
process.stdout.write(lines.map((line) => `${JSON.stringify(answer(JSON.parse(line)))}\n`).join(""));
