using System.Text.Json;

namespace ArkaneSystems.EmpireTime.Tests;

/// <summary>
///   The test vectors that every library shares.
/// </summary>
public sealed record Vectors (
  IReadOnlyDictionary<string, long> Constants,
  IReadOnlyDictionary<string, long> YearStarts,
  IReadOnlyDictionary<string, bool> LeapYears,
  VectorNames                       Names,
  IReadOnlyList<VectorInstant>      Instants,
  IReadOnlyList<VectorText>         ValidText,
  IReadOnlyList<string>             InvalidLong,
  IReadOnlyList<string>             InvalidCompact,
  IReadOnlyList<string>             InvalidWeavetime,
  IReadOnlyList<VectorFields>       InvalidFields)
{
  private static readonly JsonSerializerOptions Options = new ()
                                                          {
                                                            PropertyNamingPolicy                 = JsonNamingPolicy.SnakeCaseLower,
                                                            RespectNullableAnnotations           = true,
                                                            RespectRequiredConstructorParameters = true,
                                                          };

  public static Vectors Shared { get; } =
    JsonSerializer.Deserialize<Vectors> (json: File.ReadAllText (Path.Combine (path1: AppContext.BaseDirectory,
                                                                               path2: "test-vectors.json")),
                                         options: Vectors.Options)!;
}

public sealed record VectorNames (
  IReadOnlyList<string>     Months,
  IReadOnlyList<string>     MonthMeanings,
  IReadOnlyList<string>     Weekdays,
  IReadOnlyList<string>     Intercalaries,
  IReadOnlyList<HourInfo>   Hours,
  IReadOnlyList<HourInfo>   Watches,
  IReadOnlyList<SeasonInfo> Seasons,
  IReadOnlyList<string>     MoonPhases);

public sealed record VectorInstant (string Label, long UnixMs, ExpectedInstant Expected);

public sealed record ExpectedInstant (
  long    Moments,
  int     Year,
  int     DayOfYear,
  int?    Month,
  int?    DayOfMonth,
  string? Intercalary,
  string? Weekday,
  int?    WeekOfYear,
  int?    WeekOfMonth,
  string  Season,
  string  Name,
  bool    Rising,
  int     Minute,
  int     Pulse,
  int     Moment,
  string  Long,
  string  LongWeekday,
  string  Compact,
  string  CompactAscii,
  string  Weavetime,
  string  WeavetimePadded,
  string  UndersideTime,
  int     MoonAgeMoments,
  string  MoonPhase,
  double  MoonLit);

public sealed record VectorText (string Format, string Text, long Moments, string Note);

public sealed record VectorFields (string Label, GivenFields Fields);

public sealed record GivenFields (
  int     Year,
  string  Name,
  bool    Rising,
  int     Minute,
  int     Pulse,
  int     Moment,
  int?    DayOfYear   = null,
  int?    Month       = null,
  int?    DayOfMonth  = null,
  string? Intercalary = null);
