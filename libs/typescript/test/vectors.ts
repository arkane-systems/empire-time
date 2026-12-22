import { readFileSync } from "node:fs";

/** The expected results for an instant, as they are named in the shared file. */
export interface ExpectedInstant {
  readonly moments: number;
  readonly year: number;
  readonly day_of_year: number;
  readonly month: number | null;
  readonly day_of_month: number | null;
  readonly intercalary: string | null;
  readonly weekday: string | null;
  readonly week_of_year: number | null;
  readonly week_of_month: number | null;
  readonly season: string;
  readonly name: string;
  readonly rising: boolean;
  readonly minute: number;
  readonly pulse: number;
  readonly moment: number;
  readonly long: string;
  readonly long_weekday: string;
  readonly compact: string;
  readonly compact_ascii: string;
  readonly weavetime: string;
  readonly weavetime_padded: string;
  readonly underside_time: string;
  readonly moon_age_moments: number;
  readonly moon_phase: string;
  readonly moon_lit: number;
}

interface Vectors {
  readonly constants: Readonly<Record<string, number>>;
  readonly year_starts: Readonly<Record<string, number>>;
  readonly leap_years: Readonly<Record<string, boolean>>;
  readonly names: {
    readonly months: readonly string[];
    readonly month_meanings: readonly string[];
    readonly weekdays: readonly string[];
    readonly intercalaries: readonly string[];
    readonly hours: readonly { readonly name: string; readonly token: string }[];
    readonly watches: readonly { readonly name: string; readonly token: string }[];
    readonly seasons: readonly { readonly name: string; readonly english: string; readonly element: string }[];
    readonly moon_phases: readonly string[];
  };
  readonly instants: readonly {
    readonly label: string;
    readonly unix_ms: number;
    readonly expected: ExpectedInstant;
  }[];
  readonly valid_text: readonly {
    readonly format: "long" | "compact" | "weavetime";
    readonly text: string;
    readonly moments: number;
    readonly note: string;
  }[];
  readonly invalid_long: readonly string[];
  readonly invalid_compact: readonly string[];
  readonly invalid_weavetime: readonly string[];
  readonly invalid_fields: readonly { readonly label: string; readonly fields: Readonly<Record<string, unknown>> }[];
}

/** The test vectors that every library shares, read from where the specification keeps them. */
export const vectors: Vectors = JSON.parse(
  readFileSync(new URL("../../../spec/test-vectors.json", import.meta.url), "utf8"),
);

/** Fields named as in the shared file, renamed as this library names them. */
export function toCamelCase(fields: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [
      key.replaceAll(/_([a-z])/g, (_, letter: string) => letter.toUpperCase()),
      value,
    ]),
  );
}
