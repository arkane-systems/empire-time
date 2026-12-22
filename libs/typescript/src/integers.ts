/** Remainder of a division that floors, so that it is never negative (JavaScript's `%` can be). */
export function floorMod(dividend: number, divisor: number): number {
  const remainder = dividend % divisor;
  return remainder < 0 ? remainder + divisor : remainder + 0;
}

/** Throw a `RangeError` unless `value` is a whole number from `min` to `max`. */
export function requireInteger(value: unknown, what: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${what} must be a whole number from ${min} to ${max}, not ${String(value)}.`);
  }
  // Adding zero turns -0 into 0.
  return value + 0;
}

/** Throw a `RangeError` unless `value` is a whole number that JavaScript holds exactly. */
export function requireSafeInteger(value: unknown, what: string): number {
  return requireInteger(value, what, Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
}
