namespace ArkaneSystems.EmpireTime;

/// <summary>
///   A date in the Harmonious Calendar. It is checked when it is made, so one that exists is always a real date.
/// </summary>
/// <remarks>
///   Fields that a date does not have are <see langword="null" />: an intercalary cycle has no month, and Calibration Day
///   has no weekday either.
/// </remarks>
public sealed record ImperialDate
{
  internal const int DaysPerMonth = 27;

  private const int DaysPerWeek   = 9;
  private const int MonthsPerHalf = 6;

  // Days that come before the first day of month 1, and before that of month 7 in a normal year.
  private const int DaysBeforeFirstHalf  = 3;
  private const int DaysBeforeSecondHalf = 168;

  // Calibration Day's place in a leap year.
  private const int CalibrationDayOfYear = 168;

  // The years that an instant can reach, about 18 million either way.
  private static readonly int MinYear = ImperialInstant.MinValue.Date.Year;
  private static readonly int MaxYear = ImperialInstant.MaxValue.Date.Year;

  private ImperialDate (int year, int dayOfYear)
  {
    this.Year      = year;
    this.DayOfYear = dayOfYear;
    this.Cycle     = HarmoniousCalendar.YearStart (year) + dayOfYear - 1;

    bool isLeapYear = HarmoniousCalendar.IsLeapYear (year);

    if (isLeapYear && (dayOfYear == ImperialDate.CalibrationDayOfYear))
    {
      this.Intercalary = EmpireTime.Intercalary.CalibrationDay;
      this.Season      = Season.Summer;

      return;
    }

    // Every other day has the same place each year, once Calibration Day is taken out.
    int day = isLeapYear && (dayOfYear > ImperialDate.CalibrationDayOfYear) ? dayOfYear - 1 : dayOfYear;

    this.Weekday     = (Weekday)((day - 1) % ImperialDate.DaysPerWeek);
    this.WeekOfYear  = (day - 1) / ImperialDate.DaysPerWeek + 1;
    this.Intercalary = ImperialDate.IntercalaryOn (day);

    if (this.Intercalary is not null)
    {
      this.Season = day is >= 166 and <= 168 ? Season.Summer : Season.Winter;

      return;
    }

    bool isSecondHalf = day > ImperialDate.DaysBeforeSecondHalf;
    int  dayOfHalf    = day - 1 - (isSecondHalf ? ImperialDate.DaysBeforeSecondHalf : ImperialDate.DaysBeforeFirstHalf);
    int  month        = dayOfHalf / ImperialDate.DaysPerMonth + (isSecondHalf ? ImperialDate.MonthsPerHalf + 1 : 1);
    int  dayOfMonth   = dayOfHalf % ImperialDate.DaysPerMonth + 1;

    this.Month       = month;
    this.DayOfMonth  = dayOfMonth;
    this.WeekOfMonth = (dayOfMonth + (isSecondHalf ? 5 : 2)) / ImperialDate.DaysPerWeek + 1;
    this.Season = month switch
                  {
                    12 or 1 => Season.Winter,
                    2 or 3  => Season.Stirring,
                    4 or 5  => Season.Spring,
                    6 or 7  => Season.Summer,
                    8 or 9  => Season.Autumn,
                    _       => Season.Fading,
                  };
  }

  /// <summary>
  ///   The year. Year Zero exists, and earlier years are negative.
  /// </summary>
  public int Year { get; }

  /// <summary>
  ///   Day of the year, from 1.
  /// </summary>
  public int DayOfYear { get; }

  /// <summary>
  ///   The month, 1 to 12, or <see langword="null" /> on an intercalary cycle.
  /// </summary>
  public int? Month { get; }

  /// <summary>
  ///   Day of the month, 1 to 27, or <see langword="null" /> on an intercalary cycle.
  /// </summary>
  public int? DayOfMonth { get; }

  /// <summary>
  ///   The intercalary cycle, or <see langword="null" /> within a month.
  /// </summary>
  public Intercalary? Intercalary { get; }

  /// <summary>
  ///   The day of the week, or <see langword="null" /> on Calibration Day.
  /// </summary>
  public Weekday? Weekday { get; }

  /// <summary>
  ///   Week of the year, 1 to 37, or <see langword="null" /> on Calibration Day.
  /// </summary>
  public int? WeekOfYear { get; }

  /// <summary>
  ///   The calendar row within the month, 1 to 4, or <see langword="null" /> on an intercalary cycle.
  /// </summary>
  public int? WeekOfMonth { get; }

  /// <summary>
  ///   The season.
  /// </summary>
  public Season Season { get; }

  /// <summary>
  ///   Cycles from the epoch to dawn on this date.
  /// </summary>
  internal long Cycle { get; }

  /// <summary>
  ///   The date on a day of a year, counted from 1.
  /// </summary>
  /// <exception cref="ArgumentOutOfRangeException">There is no such day in that year.</exception>
  public static ImperialDate FromDayOfYear (int year, int dayOfYear)
  {
    ImperialDate.CheckYear (year);
    Check.Range (value: dayOfYear, min: 1, max: HarmoniousCalendar.DaysInYear (year), paramName: nameof (dayOfYear));

    return new ImperialDate (year: year, dayOfYear: dayOfYear);
  }

  /// <summary>
  ///   The date on a day of a month.
  /// </summary>
  /// <exception cref="ArgumentOutOfRangeException">There is no such month or day.</exception>
  public static ImperialDate FromMonthAndDay (int year, int month, int dayOfMonth)
  {
    ImperialDate.CheckYear (year);
    Check.Range (value: month,      min: 1, max: 2 * ImperialDate.MonthsPerHalf, paramName: nameof (month));
    Check.Range (value: dayOfMonth, min: 1, max: ImperialDate.DaysPerMonth,      paramName: nameof (dayOfMonth));

    int dayOfYear = month <= ImperialDate.MonthsPerHalf
                      ? ImperialDate.DaysBeforeFirstHalf + (month - 1) * ImperialDate.DaysPerMonth + dayOfMonth
                      : ImperialDate.DaysBeforeSecondHalf                                    +
                        (month - 1 - ImperialDate.MonthsPerHalf) * ImperialDate.DaysPerMonth +
                        dayOfMonth                                                           +
                        (HarmoniousCalendar.IsLeapYear (year) ? 1 : 0);

    return new ImperialDate (year: year, dayOfYear: dayOfYear);
  }

  /// <summary>
  ///   The date of an intercalary cycle.
  /// </summary>
  /// <exception cref="ArgumentOutOfRangeException">
  ///   There is no such intercalary cycle, or it is Calibration Day and the year is not a leap year.
  /// </exception>
  public static ImperialDate FromIntercalary (int year, Intercalary intercalary)
  {
    ImperialDate.CheckYear (year);

    int extraDay = HarmoniousCalendar.IsLeapYear (year) ? 1 : 0;

    int dayOfYear = intercalary switch
                    {
                      EmpireTime.Intercalary.YearsdawnDay                      => 1,
                      EmpireTime.Intercalary.FirstSparking                     => 2,
                      EmpireTime.Intercalary.SecondSparking                    => 3,
                      EmpireTime.Intercalary.FirstPeriast                      => 166,
                      EmpireTime.Intercalary.MidyearsDay                       => 167,
                      EmpireTime.Intercalary.CalibrationDay when extraDay == 1 => ImperialDate.CalibrationDayOfYear,
                      EmpireTime.Intercalary.CalibrationDay => throw new ArgumentOutOfRangeException (paramName: nameof (
                                                                                                        intercalary),
                                                                                                      actualValue: intercalary,
                                                                                                      message:
                                                                                                      $"Year {year} is not a leap year, so it has no Calibration Day."),
                      EmpireTime.Intercalary.SecondPeriast => 168 + extraDay,
                      EmpireTime.Intercalary.SecondEmbers  => 331 + extraDay,
                      EmpireTime.Intercalary.FirstEmbers   => 332 + extraDay,
                      EmpireTime.Intercalary.YearsendDay   => 333 + extraDay,
                      _ => throw new ArgumentOutOfRangeException (paramName: nameof (intercalary),
                                                                  actualValue: intercalary,
                                                                  message: "There is no such intercalary cycle."),
                    };

    return new ImperialDate (year: year, dayOfYear: dayOfYear);
  }

  /// <summary>
  ///   Whether an instant can reach a year.
  /// </summary>
  internal static bool IsYearInRange (int year) => (year >= ImperialDate.MinYear) && (year <= ImperialDate.MaxYear);

  /// <summary>
  ///   Whether there is such a day of the year, and an instant can reach it.
  /// </summary>
  internal static bool Exists (int year, int dayOfYear)
    => ImperialDate.IsYearInRange (year) && (dayOfYear >= 1) && (dayOfYear <= HarmoniousCalendar.DaysInYear (year));

  /// <summary>
  ///   Whether a year has an intercalary cycle, and an instant can reach it.
  /// </summary>
  internal static bool Exists (int year, Intercalary intercalary)
    => ImperialDate.IsYearInRange (year) &&
       ((intercalary != EmpireTime.Intercalary.CalibrationDay) || HarmoniousCalendar.IsLeapYear (year));

  /// <inheritdoc />
  public override string ToString () => ImperialText.FormatDate (this);

  /// <summary>
  ///   The date of a cycle, counted from the epoch.
  /// </summary>
  internal static ImperialDate FromCycle (long cycle)
  {
    (int year, int dayOfYear) = HarmoniousCalendar.FromCycle (cycle);

    return new ImperialDate (year: year, dayOfYear: dayOfYear);
  }

  // The intercalary on a day of the year from which Calibration Day has been taken out.
  private static Intercalary? IntercalaryOn (int day)
    => day switch
       {
         1   => EmpireTime.Intercalary.YearsdawnDay,
         2   => EmpireTime.Intercalary.FirstSparking,
         3   => EmpireTime.Intercalary.SecondSparking,
         166 => EmpireTime.Intercalary.FirstPeriast,
         167 => EmpireTime.Intercalary.MidyearsDay,
         168 => EmpireTime.Intercalary.SecondPeriast,
         331 => EmpireTime.Intercalary.SecondEmbers,
         332 => EmpireTime.Intercalary.FirstEmbers,
         333 => EmpireTime.Intercalary.YearsendDay,
         _   => null,
       };

  private static void CheckYear (int year)
    => Check.Range (value: year, min: ImperialDate.MinYear, max: ImperialDate.MaxYear, paramName: nameof (year));
}
