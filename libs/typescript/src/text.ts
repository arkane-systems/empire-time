import type { ImperialDate, ImperialDateInput } from "./calendar.ts";
import type { ImperialTime } from "./clock.ts";
import { MOMENTS_PER_PULSE } from "./constants.ts";
import { requireInteger, requireSafeInteger } from "./integers.ts";
import {
  HOURS,
  type HourName,
  INTERCALARIES,
  type Intercalary,
  MONTHS,
  WATCHES,
  type WatchName,
  type Weekday,
} from "./names.ts";

/** Which symbols to write. The two choices are independent, and parsers accept them all whatever is chosen. */
export interface SymbolOptions {
  /** How to mark rising and falling minutes: `←` and `→` (the default), or `+` and `-`. */
  readonly arrows?: "unicode" | "ascii";
  /** How to write ten and eleven moments: `A` and `B` (the default), or the turned digits `↊` and `↋`. */
  readonly momentDigits?: "letters" | "turned";
}

/** How to write a time of day in the long form. */
export interface TimeFormatOptions extends SymbolOptions {
  /** The smallest unit to write: the moment by default. Smaller units are cut off, never rounded. */
  readonly precision?: "minute" | "pulse" | "moment";
}

/** How to write an instant in the long form. */
export interface LongFormatOptions extends TimeFormatOptions {
  /** Whether to write the weekday after the date. Calibration Day has none, so there it is always left out. */
  readonly weekday?: boolean;
}

/** How to write an instant in weavetime. */
export interface WeavetimeFormatOptions {
  /** Whether to pad the first group to four digits, so that text sorts in order of time after the epoch. */
  readonly padded?: boolean;
}

const LETTER_DIGITS = "0123456789AB";
const TURNED_DIGITS = "0123456789↊↋";
const PULSES_PER_GROUP = 1728;

const SEGMENTS = [...HOURS, ...WATCHES];

function arrowOf(rising: boolean, options: SymbolOptions): string {
  if (options.arrows === "ascii") {
    return rising ? "+" : "-";
  }
  return rising ? "←" : "→";
}

function momentDigit(moment: number, options: SymbolOptions): string {
  return (options.momentDigits === "turned" ? TURNED_DIGITS : LETTER_DIGITS).charAt(moment);
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, "0");
}

/** Write a time of day as the long form does, such as `Sunheight→34:55.4`. */
export function formatTime(time: ImperialTime, options: TimeFormatOptions = {}): string {
  const precision = options.precision ?? "moment";
  let text = `${time.name}${arrowOf(time.rising, options)}${time.minute}`;
  if (precision !== "minute") {
    text += `:${pad(time.pulse, 2)}`;
  }
  if (precision === "moment") {
    text += `.${momentDigit(time.moment, options)}`;
  }
  return text;
}

/** Write the long form, such as `8161, Telenith 26, Sunheight→34:55.4`. */
export function formatLong(fields: ImperialDate & ImperialTime, options: LongFormatOptions): string {
  const date = fields.intercalary ?? `${MONTHS[(fields.month ?? 0) - 1]?.name} ${fields.dayOfMonth}`;
  const weekday = options.weekday && fields.weekday !== null ? `${fields.weekday}, ` : "";
  return `${fields.year}, ${date}, ${weekday}${formatTime(fields, options)}`;
}

/** Write the compact form, such as `8161:164:SHT→34:55.4`. */
export function formatCompact(fields: ImperialDate & ImperialTime, options: SymbolOptions): string {
  const token = SEGMENTS.find(({ name }) => name === fields.name)?.token;
  const arrow = arrowOf(fields.rising, options);
  const moment = momentDigit(fields.moment, options);
  return `${fields.year}:${pad(fields.dayOfYear, 3)}:${token}${arrow}${pad(fields.minute, 2)}:${pad(fields.pulse, 2)}.${moment}`;
}

/** Write weavetime, such as `65.1022.1168.1063`, from moments since the epoch. */
export function formatWeavetime(moments: number, options: WeavetimeFormatOptions): string {
  const pulses = Math.floor(moments / MOMENTS_PER_PULSE);
  let rest = Math.abs(pulses);
  const groups: string[] = [];
  for (let group = 0; group < 3; group += 1) {
    groups.unshift(pad(rest % PULSES_PER_GROUP, 4));
    rest = Math.floor(rest / PULSES_PER_GROUP);
  }
  groups.unshift(options.padded ? pad(rest, 4) : String(rest));
  return (pulses < 0 ? "-" : "") + groups.join(".");
}

// The digits are written [0-9] so that they are the same in every language: elsewhere \d takes other scripts' digits.
const YEAR = "(0|-?[1-9][0-9]*)";
const ARROW = "([←→+-])";
const MOMENT = "([0-9ABab↊↋])";
const COMPACT = new RegExp(`^${YEAR}:([0-9]{3}):([A-Z]{3})${ARROW}([0-9]{2}):([0-9]{2})\\.${MOMENT}$`);
const LONG_YEAR = new RegExp(`^${YEAR}$`);
const LONG_DAY = /^(.+) (0|[1-9][0-9]*)$/;
const LONG_TIME = new RegExp(`^([^←→+-]+)${ARROW}(0|[1-9][0-9]*)(?::([0-9]{2})(?:\\.${MOMENT})?)?$`);
const WEAVETIME = /^(-?)(0|[1-9][0-9]*|[0-9]{4})\.([0-9]{4})\.([0-9]{4})\.([0-9]{4})$/;

function match(pattern: RegExp, text: string, whole: string, form: string): readonly (string | undefined)[] {
  const result = pattern.exec(text);
  if (result === null) {
    throw new SyntaxError(`${JSON.stringify(whole)} is not in the ${form} form.`);
  }
  return result;
}

function isRising(arrow: string | undefined): boolean {
  return arrow === "←" || arrow === "+";
}

function momentOf(digit: string): number {
  const turned = TURNED_DIGITS.indexOf(digit);
  return turned >= 0 ? turned : LETTER_DIGITS.indexOf(digit.toUpperCase());
}

/** Read the compact form into fields, whose ranges are not yet checked. */
export function parseCompact(text: string): ImperialDateInput & ImperialTime {
  const [, year, dayOfYear, token, arrow, minute, pulse, moment = ""] = match(COMPACT, text, text, "compact");
  const segment = SEGMENTS.find((candidate) => candidate.token === token);
  if (segment === undefined) {
    throw new RangeError(`There is no hour or watch with the token ${token}.`);
  }
  return {
    year: Number(year),
    dayOfYear: Number(dayOfYear),
    name: segment.name,
    rising: isRising(arrow),
    minute: Number(minute),
    pulse: Number(pulse),
    moment: momentOf(moment),
  };
}

/** Read the long form into fields, whose ranges are not yet checked. */
export function parseLong(text: string): ImperialDateInput & ImperialTime & { readonly weekday?: Weekday } {
  const parts = text.normalize("NFC").replaceAll("’", "'").split(", ");
  const [yearText = "", dateText = "", ...others] = parts;
  const timeText = others.pop() ?? "";
  const [weekday, ...excess] = others;
  if (excess.length > 0) {
    throw new SyntaxError(`${JSON.stringify(text)} is not in the long form.`);
  }
  const [, year] = match(LONG_YEAR, yearText, text, "long");
  const [, name, arrow, minute, pulse = "0", moment = "0"] = match(LONG_TIME, timeText, text, "long");
  return {
    year: Number(year),
    ...parseLongDate(dateText, text),
    // Checked against the date, with the rest, when the instant is made.
    ...(weekday === undefined ? {} : { weekday: weekday as Weekday }),
    name: name as HourName | WatchName,
    rising: isRising(arrow),
    minute: Number(minute),
    pulse: Number(pulse),
    moment: momentOf(moment),
  };
}

function parseLongDate(
  dateText: string,
  whole: string,
): { readonly intercalary: Intercalary } | { readonly month: number; readonly dayOfMonth: number } {
  const intercalary = INTERCALARIES.find((name) => name === dateText);
  if (intercalary !== undefined) {
    return { intercalary };
  }
  const [, monthName, dayOfMonth] = match(LONG_DAY, dateText, whole, "long");
  const month = MONTHS.findIndex(({ name }) => name === monthName) + 1;
  if (month === 0) {
    throw new RangeError(`There is no month called ${JSON.stringify(monthName)}.`);
  }
  return { month, dayOfMonth: Number(dayOfMonth) };
}

/** Read weavetime into moments since the epoch, at the start of its pulse. */
export function parseWeavetime(text: string): number {
  const [, sign, first, ...rest] = match(WEAVETIME, text, text, "weavetime");
  let pulses = Number(first);
  for (const group of rest) {
    pulses = pulses * PULSES_PER_GROUP + requireInteger(Number(group), "A weavetime group", 0, PULSES_PER_GROUP - 1);
  }
  if (sign === "-" && pulses === 0) {
    throw new SyntaxError("Weavetime zero has no minus sign.");
  }
  return requireSafeInteger((sign === "-" ? -pulses : pulses) * MOMENTS_PER_PULSE, "Weavetime, in moments,");
}
