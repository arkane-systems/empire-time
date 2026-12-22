namespace ArkaneSystems.EmpireTime.Tests;

public class VectorTests
{
  public static TheoryData<string> InstantLabels => new (Vectors.Shared.Instants.Select (instant => instant.Label));

  public static TheoryData<string> InvalidFieldLabels => new (Vectors.Shared.InvalidFields.Select (fields => fields.Label));

  [Fact]
  public void TheVectorsAreThere ()
  {
    Assert.NotEmpty (Vectors.Shared.Instants);
    Assert.NotEmpty (Vectors.Shared.InvalidFields);
    Assert.NotEmpty (Vectors.Shared.YearStarts);
    Assert.NotEmpty (Vectors.Shared.LeapYears);
  }

  [Fact]
  public void HasTheConstants ()
  {
    IReadOnlyDictionary<string, long> constants = Vectors.Shared.Constants;

    Assert.Equal (expected: ImperialConstants.EpochUnixMilliseconds,    actual: constants["epoch_unix_ms"]);
    Assert.Equal (expected: ImperialConstants.MillisecondsPerCycle,     actual: constants["cycle_ms"]);
    Assert.Equal (expected: ImperialConstants.MomentsPerCycle,          actual: constants["moments_per_cycle"]);
    Assert.Equal (expected: ImperialConstants.FullMoonReferenceMoments, actual: constants["full_moon_reference_moments"]);
    Assert.Equal (expected: ImperialConstants.MomentsPerLunation,       actual: constants["lunation_moments"]);
  }

  [Fact]
  public void HasEveryNameInOrder ()
  {
    VectorNames names = Vectors.Shared.Names;

    Assert.Equal (expected: names.Months,        actual: ImperialNames.Months.Select (month => month.Name));
    Assert.Equal (expected: names.MonthMeanings, actual: ImperialNames.Months.Select (month => month.Meaning));
    Assert.Equal (expected: names.Weekdays,      actual: ImperialNames.Weekdays);
    Assert.Equal (expected: names.Intercalaries, actual: ImperialNames.Intercalaries);
    Assert.Equal (expected: names.Hours,         actual: ImperialNames.Hours);
    Assert.Equal (expected: names.Watches,       actual: ImperialNames.Watches);
    Assert.Equal (expected: names.Seasons,       actual: ImperialNames.Seasons);
    Assert.Equal (expected: names.MoonPhases,    actual: ImperialNames.MoonPhases);
    Assert.Equal (expected: names.MoonPhases,    actual: Enum.GetValues<MoonPhaseName> ().Select (value => value.GetName ()));
  }

  [Fact]
  public void EveryEnumerationMatchesItsNames ()
  {
    Assert.Equal (expected: ImperialNames.Weekdays,      actual: Enum.GetValues<Weekday> ().Select (value => value.GetName ()));
    Assert.Equal (expected: ImperialNames.Intercalaries, actual: Enum.GetValues<Intercalary> ().Select (value => value.GetName ()));
    Assert.Equal (expected: ImperialNames.Seasons.Select (season => season.Name),
                  actual: Enum.GetValues<Season> ().Select (value => value.GetName ()));
    Assert.Equal (expected: ImperialNames.Seasons.Select (season => season.English),
                  actual: Enum.GetValues<Season> ().Select (value => value.ToString ()));
    Assert.Equal (expected: [.. ImperialNames.Hours, .. ImperialNames.Watches],
                  actual: Enum.GetValues<HourOrWatch> ()
                              .Select (value => new HourInfo (Name: value.GetName (), Token: value.GetToken ())));

    // Those that can be typed plainly have the same name in code.
    Assert.All (collection: Enum.GetValues<Weekday> (),
                action: value => Assert.Equal (expected: value.GetName (), actual: value.ToString ()));
    Assert.All (collection: Enum.GetValues<HourOrWatch> (),
                action: value => Assert.Equal (expected: value.GetName (), actual: value.ToString ()));
  }

  [Fact]
  public void YearsStartWhereTheyShould ()
    => Assert.All (collection: Vectors.Shared.YearStarts,
                   action: pair => Assert.Equal (expected: pair.Value,
                                                 actual: HarmoniousCalendar.YearStart (int.Parse (pair.Key))));

  [Fact]
  public void LeapYearsAreRight ()
    => Assert.All (collection: Vectors.Shared.LeapYears,
                   action: pair =>
                           {
                             int year = int.Parse (pair.Key);

                             Assert.Equal (expected: pair.Value, actual: HarmoniousCalendar.IsLeapYear (year));
                             Assert.Equal (expected: pair.Value ? 334 : 333,
                                           actual: HarmoniousCalendar.DaysInYear (year));
                           });

  [Theory]
  [MemberData (nameof (VectorTests.InstantLabels))]
  public void InstantHasTheExpectedFields (string label)
  {
    (_, long unixMs, ExpectedInstant expected) = Vectors.Shared.Instants.Single (candidate => candidate.Label == label);
    ImperialInstant instant = ImperialInstant.FromUnixMilliseconds (unixMs);
    ImperialDate    date    = instant.Date;
    ImperialTime    time    = instant.Time;

    ExpectedInstant actual = expected with
                             {
                               Moments = instant.Moments,
                               Year = date.Year,
                               DayOfYear = date.DayOfYear,
                               Month = date.Month,
                               DayOfMonth = date.DayOfMonth,
                               Intercalary = date.Intercalary?.GetName (),
                               Weekday = date.Weekday?.GetName (),
                               WeekOfYear = date.WeekOfYear,
                               WeekOfMonth = date.WeekOfMonth,
                               Season = date.Season.GetName (),
                               Name = time.Name.GetName (),
                               Rising = time.IsRising,
                               Minute = time.Minute,
                               Pulse = time.Pulse,
                               Moment = time.Moment,
                               Long = instant.ToLongString (),
                               LongWeekday = instant.ToLongString (new LongFormatOptions { Weekday = true }),
                               Compact = instant.ToCompactString (),
                               CompactAscii = instant.ToCompactString (new SymbolOptions { Arrows = ArrowStyle.Ascii }),
                               Weavetime = instant.ToWeavetimeString (),
                               WeavetimePadded = instant.ToWeavetimeString (new WeavetimeFormatOptions { Padded = true }),
                               UndersideTime = instant.ToUndersideTime ().ToLongString (),
                               MoonAgeMoments = instant.ToMoonPhase ().AgeMoments,
                               MoonPhase = instant.ToMoonPhase ().Name.GetName (),
                             };

    Assert.Equal (expected: expected,         actual: actual);
    Assert.Equal (expected: expected.MoonLit, actual: instant.ToMoonPhase ().Lit, tolerance: 1e-9);
  }

  [Theory]
  [MemberData (nameof (VectorTests.InstantLabels))]
  public void InstantSurvivesTheWayBack (string label)
  {
    (_, long unixMs, ExpectedInstant expected) = Vectors.Shared.Instants.Single (candidate => candidate.Label == label);
    ImperialInstant instant = ImperialInstant.FromMoments (expected.Moments);
    ImperialTime    time    = instant.Time;

    // The first millisecond inside the same moment.
    long back = instant.ToUnixMilliseconds ();

    Assert.InRange (actual: back, low: unixMs - 62, high: unixMs);
    Assert.Equal (expected: instant, actual: ImperialInstant.FromUnixMilliseconds (back));
    Assert.NotEqual (expected: instant, actual: ImperialInstant.FromUnixMilliseconds (back - 1));

    Assert.Equal (expected: instant, actual: ImperialInstant.FromDate (date: instant.Date, time: time));
    Assert.Equal (expected: instant,
                  actual: ImperialInstant.FromDate (date: ImperialDate.FromDayOfYear (year: expected.Year,
                                                                                      dayOfYear: expected.DayOfYear),
                                                    time: time));

    ImperialDate byName = expected.Intercalary is null
                            ? ImperialDate.FromMonthAndDay (year: expected.Year,
                                                            month: expected.Month!.Value,
                                                            dayOfMonth: expected.DayOfMonth!.Value)
                            : ImperialDate.FromIntercalary (year: expected.Year,
                                                            intercalary: VectorTests.IntercalaryNamed (expected.Intercalary));

    Assert.Equal (expected: instant.Date, actual: byName);
  }

  [Theory]
  [MemberData (nameof (VectorTests.InvalidFieldLabels))]
  public void FieldsThatMakeNoInstantAreRefused (string label)
  {
    GivenFields fields = Vectors.Shared.InvalidFields.Single (candidate => candidate.Label == label).Fields;

    Assert.Throws<ArgumentOutOfRangeException> (() => ImperialInstant.FromDate (date: VectorTests.DateOf (fields),
                                                                                time: VectorTests.TimeOf (fields)));
  }

  private static ImperialDate DateOf (GivenFields fields)
    => fields switch
       {
         { DayOfYear: { } dayOfYear } => ImperialDate.FromDayOfYear (year: fields.Year, dayOfYear: dayOfYear),
         { Month: { } month, DayOfMonth: { } dayOfMonth } =>
           ImperialDate.FromMonthAndDay (year: fields.Year, month: month, dayOfMonth: dayOfMonth),
         { Intercalary: { } name } => ImperialDate.FromIntercalary (year: fields.Year,
                                                                    intercalary: VectorTests.IntercalaryNamed (name)),
         _ => throw new InvalidOperationException ("The vector gives no date."),
       };

  private static ImperialTime TimeOf (GivenFields fields)
    => new (name: Enum.Parse<HourOrWatch> (fields.Name),
            isRising: fields.Rising,
            minute: fields.Minute,
            pulse: fields.Pulse,
            moment: fields.Moment);

  private static Intercalary IntercalaryNamed (string name)
    => Enum.GetValues<Intercalary> ().Single (value => value.GetName () == name);
}
