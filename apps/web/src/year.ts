import { INTERCALARIES, MONTHS } from "@arkane-systems/empire-time";

/** A month, or a day outside the months. */
export interface YearEntry {
  readonly name: string;
  /** What the name means. Only months have one. */
  readonly meaning: string | null;
}

const day = (name: string): YearEntry => ({ name, meaning: null });

/** The whole of a leap year, in order: Calibration Day comes after Midyear's Day. */
export const YEAR: readonly YearEntry[] = [
  ...INTERCALARIES.slice(0, 3).map(day),
  ...MONTHS.slice(0, 6),
  ...INTERCALARIES.slice(3, 7).map(day),
  ...MONTHS.slice(6),
  ...INTERCALARIES.slice(7).map(day),
];

/** The words for a tooltip, such as `Telenith: “Flowering”`, or the name alone for a day outside the months. */
export const describe = ({ name, meaning }: YearEntry): string => (meaning === null ? name : `${name}: “${meaning}”`);
