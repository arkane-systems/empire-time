import { type ImperialFields, WEEKDAYS } from "@arkane-systems/empire-time";
import { range } from "./kit.ts";

// What the Imperial faces have in common, whatever they look like.

/** The rings have a place for each weekday and each week of the month, and one more for the days that have neither. */
export const WEEKDAY_PLACES = WEEKDAYS.length + 1;
export const WEEK_PLACES = 5;

export const weekdayPlace = ({ weekday }: ImperialFields): number =>
  weekday === null ? WEEKDAY_PLACES - 1 : WEEKDAYS.indexOf(weekday);
export const weekPlace = ({ weekOfMonth }: ImperialFields): number =>
  weekOfMonth === null ? WEEK_PLACES - 1 : weekOfMonth - 1;

/** The month and the day of it, or the name of a day outside the months. */
export const dateName = ({ intercalary, month, dayOfMonth }: ImperialFields, months: readonly string[]): string =>
  intercalary ?? `${months[(month ?? 1) - 1]} ${dayOfMonth}`;

/** The minutes at each eighth of the way through an hour or a watch: up to its name, and down again. */
export const minuteNumbers = (night: boolean): number[] => range(8, (i) => (i <= 4 ? i : 8 - i) * (night ? 18 : 9));
