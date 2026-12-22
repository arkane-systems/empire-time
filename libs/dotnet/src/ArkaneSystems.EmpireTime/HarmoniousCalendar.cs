namespace ArkaneSystems.EmpireTime;

/// <summary>
///   The years of the Harmonious Calendar.
/// </summary>
public static class HarmoniousCalendar
{
  private const int DaysInNormalYear = 333;

  /// <summary>
  ///   Whether a year has a Calibration Day: when it is divisible by 3 but not by 30. Year Zero is not a leap year.
  /// </summary>
  public static bool IsLeapYear (int year) => (year % 3 == 0) && (year % 30 != 0);

  /// <summary>
  ///   Cycles in a year: 333, or 334 in a leap year.
  /// </summary>
  public static int DaysInYear (int year)
    => HarmoniousCalendar.IsLeapYear (year) ? HarmoniousCalendar.DaysInNormalYear + 1 : HarmoniousCalendar.DaysInNormalYear;

  /// <summary>
  ///   Cycles from the epoch to dawn on Yearsdawn Day of a year.
  /// </summary>
  public static long YearStart (int year)
  {
    long previous      = (long)year - 1;
    long divisibleBy3  = FloorMath.DivRem (dividend: previous, divisor: 3).Quotient;
    long divisibleBy30 = FloorMath.DivRem (dividend: previous, divisor: 30).Quotient;

    return (long)HarmoniousCalendar.DaysInNormalYear * year + divisibleBy3 - divisibleBy30;
  }

  /// <summary>
  ///   The year in which a cycle falls, and the day of that year, from 1.
  /// </summary>
  internal static (int Year, int DayOfYear) FromCycle (long cycle)
  {
    // The mean year is 333.3 cycles exactly, so this estimate is never more than a year out.
    var year = (int)FloorMath.DivRem (dividend: cycle * 10, divisor: 3333).Quotient;

    while (HarmoniousCalendar.YearStart (year) > cycle)
    {
      year--;
    }

    while (HarmoniousCalendar.YearStart (year + 1) <= cycle)
    {
      year++;
    }

    return (year, (int)(cycle - HarmoniousCalendar.YearStart (year)) + 1);
  }
}
