namespace ArkaneSystems.EmpireTime.Tests;

public class InstantTests
{
  private const long MaxMoments = 9_007_199_254_740_991;

  private static readonly ImperialInstant Midyear =
    ImperialInstant.FromDate (ImperialDate.FromIntercalary (year: 8161, intercalary: Intercalary.MidyearsDay));

  [Fact]
  public void ConvertsDateTimeOffsetBothWays ()
  {
    var utc = new DateTimeOffset (year: 2026, month: 12, day: 25, hour: 15, minute: 4, second: 33, offset: TimeSpan.Zero);

    Assert.Equal (expected: InstantTests.Midyear, actual: ImperialInstant.FromDateTimeOffset (utc));
    Assert.Equal (expected: InstantTests.Midyear,
                  actual: ImperialInstant.FromDateTimeOffset (utc.ToOffset (TimeSpan.FromHours (-6))));
    Assert.Equal (expected: utc,           actual: InstantTests.Midyear.ToDateTimeOffset ());
    Assert.Equal (expected: TimeSpan.Zero, actual: InstantTests.Midyear.ToDateTimeOffset ().Offset);
  }

  [Fact]
  public void TicksAndMillisecondsAgree ()
  {
    DateTimeOffset start = DateTimeOffset.FromUnixTimeMilliseconds (-3);

    for (var tick = 0; tick < 100_000; tick += 7)
    {
      DateTimeOffset  time    = start.AddTicks (tick);
      ImperialInstant instant = ImperialInstant.FromDateTimeOffset (time);
      var             back    = instant.ToDateTimeOffset ();

      // The first tick inside the same moment, and the last inside the one before.
      Assert.InRange (actual: time - back, low: TimeSpan.Zero, high: TimeSpan.FromTicks (626_929));
      Assert.Equal (expected: instant,                 actual: ImperialInstant.FromDateTimeOffset (back));
      Assert.Equal (expected: instant.AddMoments (-1), actual: ImperialInstant.FromDateTimeOffset (back.AddTicks (-1)));

      if (time.Ticks % TimeSpan.TicksPerMillisecond == 0)
      {
        Assert.Equal (expected: instant, actual: ImperialInstant.FromUnixMilliseconds (time.ToUnixTimeMilliseconds ()));
      }
    }
  }

  [Fact]
  public void ConvertsTheFurthestTimesThatDateTimeOffsetHolds ()
  {
    // 190,679,439,327 seconds after the epoch, at 93,600 to the cycle and 333.3 cycles to the year.
    Assert.Equal (expected: 6112, actual: ImperialInstant.FromDateTimeOffset (DateTimeOffset.MinValue).Date.Year);

    ImperialInstant last = ImperialInstant.FromDateTimeOffset (DateTimeOffset.MaxValue);

    Assert.Equal (expected: last, actual: ImperialInstant.FromDateTimeOffset (last.ToDateTimeOffset ()));
  }

  [Fact]
  public void FailsClearlyBeyondThem ()
  {
    ImperialInstant first = ImperialInstant.FromDateTimeOffset (DateTimeOffset.MinValue);
    ImperialInstant last  = ImperialInstant.FromDateTimeOffset (DateTimeOffset.MaxValue);

    foreach (ImperialInstant instant in new[]
                                        {
                                          first.AddMoments (-1),
                                          last.AddMoments (1),
                                          default,
                                          ImperialInstant.MinValue,
                                          ImperialInstant.MaxValue,
                                        })
    {
      Assert.Throws<InvalidOperationException> (() => instant.ToDateTimeOffset ());
    }
  }

  [Fact]
  public void ReadsTheSystemClock ()
  {
    DateTimeOffset before = DateTimeOffset.UtcNow;
    var            now    = ImperialInstant.Now.ToDateTimeOffset ();

    Assert.InRange (actual: now, low: before.AddMilliseconds (-63), high: DateTimeOffset.UtcNow);
  }

  [Fact]
  public void DefaultIsTheEpoch ()
  {
    Assert.Equal (expected: ImperialConstants.EpochUnixMilliseconds, actual: default (ImperialInstant).ToUnixMilliseconds ());
    Assert.Equal (expected: ImperialDate.FromDayOfYear (year: 0, dayOfYear: 1), actual: default (ImperialInstant).Date);
    Assert.Equal (expected: ImperialTime.Dawn, actual: default (ImperialInstant).Time);
  }

  [Fact]
  public void WorksAtTheEndsOfItsRange ()
  {
    Assert.Equal (expected: -InstantTests.MaxMoments, actual: ImperialInstant.MinValue.Moments);
    Assert.Equal (expected: InstantTests.MaxMoments,  actual: ImperialInstant.MaxValue.Moments);

    foreach (ImperialInstant instant in new[] { ImperialInstant.MinValue, ImperialInstant.MaxValue })
    {
      Assert.Equal (expected: instant, actual: ImperialInstant.FromDate (date: instant.Date, time: instant.Time));
      Assert.Equal (expected: instant, actual: ImperialInstant.FromUnixMilliseconds (instant.ToUnixMilliseconds ()));
      Assert.Equal (expected: instant.Date,
                    actual: ImperialDate.FromDayOfYear (year: instant.Date.Year, dayOfYear: instant.Date.DayOfYear));
    }

    Assert.Equal (expected: 2 * InstantTests.MaxMoments, actual: ImperialInstant.MaxValue.MomentsSince (ImperialInstant.MinValue));
  }

  [Theory]
  [InlineData (long.MinValue)]
  [InlineData (long.MaxValue)]
  [InlineData (-InstantTests.MaxMoments - 1)]
  [InlineData (InstantTests.MaxMoments  + 1)]
  public void RefusesMomentsBeyondItsRange (long moments)
    => Assert.Throws<ArgumentOutOfRangeException> (() => ImperialInstant.FromMoments (moments));

  [Fact]
  public void RefusesAnythingElseBeyondItsRange ()
  {
    long last     = ImperialInstant.MaxValue.ToUnixMilliseconds ();
    long first    = ImperialInstant.MinValue.ToUnixMilliseconds ();
    int  lastYear = ImperialInstant.MaxValue.Date.Year;

    Action[] attempts =
    [
      () => ImperialInstant.FromUnixMilliseconds (last  + 63),
      () => ImperialInstant.FromUnixMilliseconds (first - 1),
      () => ImperialInstant.FromUnixMilliseconds (long.MaxValue),
      () => ImperialInstant.FromUnixMilliseconds (long.MinValue),
      () => ImperialInstant.MaxValue.AddMoments (1),
      () => ImperialInstant.MinValue.AddMoments (-1),
      () => ImperialInstant.MaxValue.AddMoments (long.MaxValue),
      () => ImperialInstant.MinValue.AddCycles (long.MinValue),
      () => ImperialInstant.FromDate (ImperialDate.FromDayOfYear (year: lastYear, dayOfYear: 333)),
      () => ImperialDate.FromDayOfYear (year: lastYear + 1, dayOfYear: 1),
      () => ImperialDate.FromDayOfYear (year: int.MaxValue, dayOfYear: 1),
      () => ImperialDate.FromDayOfYear (year: int.MinValue, dayOfYear: 1),
    ];

    Assert.All (collection: attempts, action: attempt => Assert.Throws<ArgumentOutOfRangeException> (attempt));
  }

  [Fact]
  public void AddsAndSubtractsCycles ()
  {
    var time = new ImperialTime (name: HourOrWatch.Restful, isRising: false, minute: 72, pulse: 5, moment: 11);
    ImperialInstant instant =
      ImperialInstant.FromDate (date: ImperialDate.FromIntercalary (year: 8163, intercalary: Intercalary.MidyearsDay), time: time);

    Assert.Equal (expected: Intercalary.CalibrationDay, actual: instant.AddCycles (1).Date.Intercalary);
    Assert.Equal (expected: time,                       actual: instant.AddCycles (1).Time);
    Assert.Equal (expected: instant,                    actual: instant.AddCycles (-400).AddCycles (400));
    Assert.Equal (expected: -ImperialConstants.MomentsPerCycle - 7L,
                  actual: instant.MomentsSince (instant.AddCycles (1).AddMoments (7)));
  }

  [Fact]
  public void PutsInstantsInOrder ()
  {
    ImperialInstant earlier = InstantTests.Midyear.AddMoments (-1);
    ImperialInstant same    = ImperialInstant.FromMoments (InstantTests.Midyear.Moments);

    Assert.True ((earlier < InstantTests.Midyear)  &&
                 (earlier <= InstantTests.Midyear) &&
                 !(earlier > InstantTests.Midyear) &&
                 !(earlier >= InstantTests.Midyear));
    Assert.True ((same <= InstantTests.Midyear) &&
                 (same >= InstantTests.Midyear) &&
                 !(same < InstantTests.Midyear) &&
                 !(same > InstantTests.Midyear) &&
                 (same == InstantTests.Midyear));
    Assert.Equal (expected: [earlier, InstantTests.Midyear], actual: new[] { InstantTests.Midyear, earlier }.Order ());
    Assert.Equal (expected: 1,                               actual: InstantTests.Midyear.CompareTo (obj: null));
    Assert.True (InstantTests.Midyear.CompareTo ((object)earlier) > 0);
    Assert.Throws<ArgumentException> (() => InstantTests.Midyear.CompareTo ("noon"));
  }

  [Fact]
  public void CountsCyclesBeforeTheEpochDownwards ()
  {
    Assert.Equal (expected: -1, actual: ImperialInstant.FromMoments (-1).Cycle);
    Assert.Equal (expected: -1, actual: ImperialInstant.FromMoments (-ImperialConstants.MomentsPerCycle).Cycle);
    Assert.Equal (expected: -2, actual: ImperialInstant.FromMoments (-ImperialConstants.MomentsPerCycle - 1).Cycle);
  }

  [Fact]
  public void RefusesNamesThatDoNotExist ()
  {
    Action[] attempts =
    [
      () => ImperialDate.FromIntercalary (year: 8161, intercalary: (Intercalary)10),
      () => ImperialDate.FromIntercalary (year: 8161, intercalary: (Intercalary)(-1)),
      () => _ = new ImperialTime (name: (HourOrWatch)18,   isRising: true, minute: 0),
      () => _ = new ImperialTime (name: (HourOrWatch)(-1), isRising: true, minute: 0),
      () => ((Weekday)9).GetName (),
      () => ((Season)(-1)).GetName (),
    ];

    Assert.All (collection: attempts, action: attempt => Assert.Throws<ArgumentOutOfRangeException> (attempt));
    Assert.Throws<ArgumentNullException> (() => ImperialInstant.FromDate (null!));
  }

  [Fact]
  public void DependsOnNothing ()
    => Assert.All (collection: typeof (ImperialInstant).Assembly.GetReferencedAssemblies (),
                   action: name => Assert.StartsWith (expectedStartString: "System.",
                                                      actualString: name.Name));
}
