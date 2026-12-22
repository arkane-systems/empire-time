namespace ArkaneSystems.EmpireTime;

/// <summary>
///   Division that rounds down, so that times before the epoch work. C#'s own operators round towards zero.
/// </summary>
internal static class FloorMath
{
  /// <summary>
  ///   Divide by a positive number, rounding down, and give the remainder, which is never negative.
  /// </summary>
  internal static (long Quotient, long Remainder) DivRem (long dividend, long divisor)
  {
    (long quotient, long remainder) = Math.DivRem (left: dividend, right: divisor);

    return remainder < 0 ? (quotient - 1, remainder + divisor) : (quotient, remainder);
  }
}
