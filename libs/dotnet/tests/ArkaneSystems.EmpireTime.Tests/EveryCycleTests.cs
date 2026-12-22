namespace ArkaneSystems.EmpireTime.Tests;

public class EveryCycleTests
{
  [Fact]
  public void ConsecutiveCyclesHaveConsecutiveDates ()
  {
    List<Day> normal = EveryCycleTests.Layout (isLeapYear: false);
    List<Day> leap   = EveryCycleTests.Layout (isLeapYear: true);

    Assert.Equal (expected: 333, actual: normal.Count);
    Assert.Equal (expected: 334, actual: leap.Count);

    ImperialInstant instant  = ImperialInstant.FromDate (ImperialDate.FromDayOfYear (year: -100, dayOfYear: 1));
    var             weekdays = 0;

    for (int year = -100; year <= 9000; year++)
    {
      List<Day> days = (year % 3 == 0) && (year % 30 != 0) ? leap : normal;

      for (var index = 0; index < days.Count; index++)
      {
        Day          expected = days[index];
        ImperialDate date     = instant.Date;
        Weekday?     weekday  = expected.Intercalary == Intercalary.CalibrationDay ? null : (Weekday)(weekdays++ % 9);

        bool isRight = (date.Year                                                                               == year)      &&
                       (date.DayOfYear                                                                          == index + 1) &&
                       (new Day (Intercalary: date.Intercalary, Month: date.Month, DayOfMonth: date.DayOfMonth) == expected)  &&
                       (date.Weekday                                                                            == weekday)   &&
                       (ImperialInstant.FromDate (date)                                                         == instant);

        if (!isRight)
        {
          Assert.Fail ($"Expected {year}, {expected}, {weekday}; got {date}.");
        }

        instant = instant.AddCycles (1);
      }
    }

    Assert.Equal (expected: HarmoniousCalendar.YearStart (9001), actual: instant.Cycle);
  }

  // The days of a year, written out from the specification's table.
  private static List<Day> Layout (bool isLeapYear)
    =>
    [
      EveryCycleTests.On (Intercalary.YearsdawnDay),
      EveryCycleTests.On (Intercalary.FirstSparking),
      EveryCycleTests.On (Intercalary.SecondSparking),
      .. EveryCycleTests.MonthsFrom (1),
      EveryCycleTests.On (Intercalary.FirstPeriast),
      EveryCycleTests.On (Intercalary.MidyearsDay),
      .. isLeapYear ? new[] { EveryCycleTests.On (Intercalary.CalibrationDay) } : [],
      EveryCycleTests.On (Intercalary.SecondPeriast),
      .. EveryCycleTests.MonthsFrom (7),
      EveryCycleTests.On (Intercalary.SecondEmbers),
      EveryCycleTests.On (Intercalary.FirstEmbers),
      EveryCycleTests.On (Intercalary.YearsendDay),
    ];

  private static Day On (Intercalary intercalary) => new (Intercalary: intercalary, Month: null, DayOfMonth: null);

  private static IEnumerable<Day> MonthsFrom (int first)
    => from month in Enumerable.Range (start: first, count: 6)
       from day in Enumerable.Range (start: 1, count: 27)
       select new Day (Intercalary: null, Month: month, DayOfMonth: day);

  private sealed record Day (Intercalary? Intercalary, int? Month, int? DayOfMonth);
}
