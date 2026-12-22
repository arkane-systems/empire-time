import { cycleOfDate, dateOfCycle, type ImperialDate, type ImperialDateInput } from "./calendar.ts";
import { type ImperialTime, momentsOfTime, timeOfMoments } from "./clock.ts";
import { EPOCH_UNIX_MILLISECONDS, MILLISECONDS_PER_CYCLE, MOMENTS_PER_CYCLE } from "./constants.ts";
import { requireSafeInteger } from "./integers.ts";
import { type MoonPhase, moonPhaseOf } from "./moon.ts";
import {
  formatCompact,
  formatLong,
  formatWeavetime,
  type LongFormatOptions,
  parseCompact,
  parseLong,
  parseWeavetime,
  type SymbolOptions,
  type WeavetimeFormatOptions,
} from "./text.ts";

/** Every field of an instant: its date and its time of day. */
export interface ImperialFields extends ImperialDate, ImperialTime {}

/** The fields that make an instant. Without a time, it is dawn, when the cycle begins. */
export type ImperialFieldsInput = ImperialDateInput & (ImperialTime | { readonly [K in keyof ImperialTime]?: never });

const DAWN: ImperialTime = { name: "Mistful", rising: true, minute: 0, pulse: 0, moment: 0 };
const TIME_FIELDS = ["name", "rising", "minute", "pulse", "moment"] as const;

/** Moments in a cycle over milliseconds in a cycle, in lowest terms: 648 / 40625. */
const RATIO_MOMENTS = 648;
const RATIO_MILLISECONDS = 40_625;

/** The furthest a JavaScript `Date` reaches either side of 1970, in milliseconds. */
const MAX_DATE_MILLISECONDS = 8.64e15;

/**
 * An instant in Imperial time: a count of whole moments since the Harmonious Epoch. It never changes once made.
 *
 * Instants can be compared with `<` and `>`. Use `equals` to test for the same instant, since `===` compares objects.
 */
export class ImperialInstant {
  /** The earliest instant, about 18 million years before the epoch. */
  static readonly MIN = new ImperialInstant(Number.MIN_SAFE_INTEGER);
  /** The latest instant, about 18 million years after the epoch. */
  static readonly MAX = new ImperialInstant(Number.MAX_SAFE_INTEGER);

  /** Whole moments since the Harmonious Epoch; negative before it. */
  readonly moments: number;

  private constructor(moments: number) {
    this.moments = requireSafeInteger(moments, "An instant, in moments since the epoch,");
  }

  /** The instant a number of whole moments after the epoch. */
  static fromMoments(moments: number): ImperialInstant {
    return new ImperialInstant(moments);
  }

  /** The instant that contains a time in whole Unix milliseconds. */
  static fromUnixMilliseconds(milliseconds: number): ImperialInstant {
    const elapsed = requireSafeInteger(
      requireSafeInteger(milliseconds, "Unix milliseconds") - EPOCH_UNIX_MILLISECONDS,
      "Milliseconds since the epoch",
    );
    // Taking out the whole cycles first keeps every step within what a number holds exactly.
    const cycle = Math.floor(elapsed / MILLISECONDS_PER_CYCLE);
    const within = elapsed - cycle * MILLISECONDS_PER_CYCLE;
    return new ImperialInstant(cycle * MOMENTS_PER_CYCLE + Math.floor((within * RATIO_MOMENTS) / RATIO_MILLISECONDS));
  }

  /** The instant that contains a `Date`. */
  static fromDate(date: Date): ImperialInstant {
    return ImperialInstant.fromUnixMilliseconds(date.getTime());
  }

  /** The present instant, from the system clock. */
  static now(): ImperialInstant {
    return ImperialInstant.fromUnixMilliseconds(Date.now());
  }

  /**
   * The instant with the given date and time of day.
   *
   * Throws a `RangeError` if there is no such date or time, or if fields are given that do not agree. The result of
   * `toFields` is always accepted.
   */
  static fromFields(fields: ImperialFieldsInput): ImperialInstant {
    const hasTime = TIME_FIELDS.some((field) => fields[field] !== undefined);
    const time = hasTime ? momentsOfTime(fields as ImperialTime) : momentsOfTime(DAWN);
    return new ImperialInstant(cycleOfDate(fields) * MOMENTS_PER_CYCLE + time);
  }

  /**
   * Read the long form, such as `8161, Telenith 26, Sunheight→34:55.4`.
   *
   * The weekday may be given after the date, and must then be right. Missing pulses or moments count as zero. Throws a
   * `SyntaxError` if the text is not in this form, or a `RangeError` if there is no such date or time.
   */
  static parseLong(text: string): ImperialInstant {
    return ImperialInstant.fromFields(parseLong(text));
  }

  /**
   * Read the compact form, such as `8161:164:SHT→34:55.4`. It always means Imperial Standard Time.
   *
   * Throws a `SyntaxError` if the text is not in this form, or a `RangeError` if there is no such date or time.
   */
  static parseCompact(text: string): ImperialInstant {
    return ImperialInstant.fromFields(parseCompact(text));
  }

  /**
   * Read weavetime, such as `65.1022.1168.1063`, giving the first moment of its pulse.
   *
   * Throws a `SyntaxError` if the text is not in this form, or a `RangeError` if a group is too large.
   */
  static parseWeavetime(text: string): ImperialInstant {
    return new ImperialInstant(parseWeavetime(text));
  }

  /** Whole cycles from the epoch to the dawn that began this cycle. */
  get cycle(): number {
    return Math.floor(this.moments / MOMENTS_PER_CYCLE);
  }

  /** The date and time of day. */
  toFields(): ImperialFields {
    const cycle = this.cycle;
    return { ...dateOfCycle(cycle), ...timeOfMoments(this.moments - cycle * MOMENTS_PER_CYCLE) };
  }

  /**
   * The time of day on Underside, where day and night are exchanged. The date is the same as on Upperside.
   *
   * This is for display only, with `formatTime`. Text that is to be read back is always Imperial Standard Time.
   */
  toUndersideTime(): ImperialTime {
    const within = this.moments - this.cycle * MOMENTS_PER_CYCLE;
    return timeOfMoments((within + MOMENTS_PER_CYCLE / 2) % MOMENTS_PER_CYCLE);
  }

  /** Seléne's phase. */
  toMoonPhase(): MoonPhase {
    return moonPhaseOf(this.moments);
  }

  /** Write the long form, such as `8161, Telenith 26, Sunheight→34:55.4`. */
  toLongString(options: LongFormatOptions = {}): string {
    return formatLong(this.toFields(), options);
  }

  /** Write the compact form, such as `8161:164:SHT→34:55.4`. It does not sort in order of time. */
  toCompactString(options: SymbolOptions = {}): string {
    return formatCompact(this.toFields(), options);
  }

  /** Write weavetime, such as `65.1022.1168.1063`: whole pulses since the epoch, in groups of 1,728. */
  toWeavetimeString(options: WeavetimeFormatOptions = {}): string {
    return formatWeavetime(this.moments, options);
  }

  /** The complete long form, with the default symbols. */
  toString(): string {
    return this.toLongString();
  }

  /**
   * The first whole Unix millisecond within this instant. Converting it back gives the same instant.
   *
   * Throws a `RangeError` if a number cannot hold it exactly.
   */
  toUnixMilliseconds(): number {
    const cycle = this.cycle;
    const within = this.moments - cycle * MOMENTS_PER_CYCLE;
    const elapsed = cycle * MILLISECONDS_PER_CYCLE + Math.ceil((within * RATIO_MILLISECONDS) / RATIO_MOMENTS);
    requireSafeInteger(elapsed, "Milliseconds since the epoch");
    return requireSafeInteger(elapsed + EPOCH_UNIX_MILLISECONDS, "Unix milliseconds");
  }

  /** This instant as a `Date`. Throws a `RangeError` if it is beyond the dates that `Date` can hold. */
  toDate(): Date {
    const milliseconds = this.toUnixMilliseconds();
    if (Math.abs(milliseconds) > MAX_DATE_MILLISECONDS) {
      throw new RangeError("This instant is beyond the dates that Date can hold.");
    }
    return new Date(milliseconds);
  }

  /** The instant a number of whole cycles later, or earlier if negative, at the same time of day. */
  addCycles(cycles: number): ImperialInstant {
    return this.addMoments(requireSafeInteger(cycles, "Cycles") * MOMENTS_PER_CYCLE);
  }

  /** The instant a number of whole moments later, or earlier if negative. */
  addMoments(moments: number): ImperialInstant {
    return new ImperialInstant(this.moments + requireSafeInteger(moments, "Moments"));
  }

  /** Whole moments from another instant to this one; negative if this one is earlier. */
  momentsSince(other: ImperialInstant): number {
    return requireSafeInteger(this.moments - other.moments, "The difference, in moments,");
  }

  /** Whether this is the same instant as another. */
  equals(other: ImperialInstant): boolean {
    return this.moments === other.moments;
  }

  /** Order two instants, earliest first, for use with `Array.prototype.sort`. */
  static compare(a: ImperialInstant, b: ImperialInstant): number {
    return a.moments - b.moments;
  }

  /** The count of moments, which lets instants be compared with `<` and `>`. */
  valueOf(): number {
    return this.moments;
  }
}
