namespace ArkaneSystems.EmpireTime;

/// <summary>
///   A month's name and what it means.
/// </summary>
/// <param name="Name">The name.</param>
/// <param name="Meaning">What it means in English.</param>
public sealed record MonthInfo (string Name, string Meaning);

/// <summary>
///   A season's names and its element.
/// </summary>
/// <param name="Name">The name.</param>
/// <param name="English">The English name.</param>
/// <param name="Element">The element that goes with the season.</param>
public sealed record SeasonInfo (string Name, string English, string Element);

/// <summary>
///   The name of an hour or a watch, and its token.
/// </summary>
/// <param name="Name">The name.</param>
/// <param name="Token">The three letters that stand in for its ideograph, used in the compact form.</param>
public sealed record HourInfo (string Name, string Token);

/// <summary>
///   Every name in the calendar and the clock, in order.
/// </summary>
public static class ImperialNames
{
  /// <summary>
  ///   The twelve months. Month 1 is the first.
  /// </summary>
  public static IReadOnlyList<MonthInfo> Months { get; } =
    [
      new (Name: "Dergálmath", Meaning: "Deep-winter"),
      new (Name: "Tilenmot", Meaning: "Melting"),
      new (Name: "Gradakhmath", Meaning: "Storms"),
      new (Name: "Calith", Meaning: "Greening"),
      new (Name: "Súnarast", Meaning: "Closest shining-one"),
      new (Name: "Telenith", Meaning: "Flowering"),
      new (Name: "Mélinmot", Meaning: "Warmth-height"),
      new (Name: "Calencail", Meaning: "Greenleaf"),
      new (Name: "Pérúnmot", Meaning: "Harvest"),
      new (Name: "Yrnaes", Meaning: "Fading"),
      new (Name: "Cailmaen", Meaning: "Leaf-fall"),
      new (Name: "Gálrác", Meaning: "Cold-claw"),
    ];

  /// <summary>
  ///   The nine days of the week, in the order of <see cref="Weekday" />.
  /// </summary>
  public static IReadOnlyList<string> Weekdays { get; } =
    [
      "Amphimis", "Sulamis", "Sudmis", "Vertmis", "Fyrmis", "Andrumis", "Elarmis", "Islamis", "Nyxis",
    ];

  /// <summary>
  ///   The ten cycles that belong to no month, in the order of <see cref="Intercalary" />.
  /// </summary>
  public static IReadOnlyList<string> Intercalaries { get; } =
    [
      "Yearsdawn Day",
      "1st Sparking",
      "2nd Sparking",
      "1st Periast",
      "Midyear's Day",
      "Calibration Day",
      "2nd Periast",
      "2nd Embers",
      "1st Embers",
      "Yearsend Day",
    ];

  /// <summary>
  ///   The six seasons, in the order of <see cref="Season" />.
  /// </summary>
  public static IReadOnlyList<SeasonInfo> Seasons { get; } =
    [
      new (Name: "Gálráhas", English: "Winter", Element: "Stone"),
      new (Name: "Léthalhas", English: "Stirring", Element: "Air"),
      new (Name: "Cállahas", English: "Spring", Element: "Water"),
      new (Name: "Mélihas", English: "Summer", Element: "Fire"),
      new (Name: "Leirhas", English: "Autumn", Element: "Wood"),
      new (Name: "Yrnaehas", English: "Fading", Element: "Metal"),
    ];

  /// <summary>
  ///   The twelve hours of the day, in order from dawn.
  /// </summary>
  public static IReadOnlyList<HourInfo> Hours { get; } =
    [
      new (Name: "Mistful", Token: "MST"),
      new (Name: "Mornbright", Token: "MBR"),
      new (Name: "Wakening", Token: "WKN"),
      new (Name: "Midmorn", Token: "MMN"),
      new (Name: "Highmorn", Token: "HMN"),
      new (Name: "Sunheight", Token: "SHT"),
      new (Name: "Interlude", Token: "INT"),
      new (Name: "Waterclock", Token: "WCK"),
      new (Name: "Courtly", Token: "CRT"),
      new (Name: "Studious", Token: "STD"),
      new (Name: "Nightingale", Token: "NGT"),
      new (Name: "Twilight", Token: "TWI"),
    ];

  /// <summary>
  ///   The six watches of the night, in order from dusk.
  /// </summary>
  public static IReadOnlyList<HourInfo> Watches { get; } =
    [
      new (Name: "Wineglass", Token: "WGL"),
      new (Name: "Candleglass", Token: "CDL"),
      new (Name: "Restful", Token: "RST"),
      new (Name: "Highnight", Token: "HNT"),
      new (Name: "Moonheight", Token: "MHT"),
      new (Name: "Foredawn", Token: "FDN"),
    ];

  /// <summary>
  ///   The eight phases of the moon, in the order of <see cref="MoonPhaseName" />.
  /// </summary>
  public static IReadOnlyList<string> MoonPhases { get; } =
    [
      "new", "waxing crescent", "first quarter", "waxing gibbous", "full", "waning gibbous", "last quarter", "waning crescent",
    ];

  /// <summary>
  ///   The hours and then the watches, in the order of <see cref="HourOrWatch" />.
  /// </summary>
  internal static IReadOnlyList<HourInfo> HoursAndWatches { get; } = [.. ImperialNames.Hours, .. ImperialNames.Watches];

  /// <summary>
  ///   The weekday's name.
  /// </summary>
  public static string GetName (this Weekday weekday)
    => ImperialNames.Find (names: ImperialNames.Weekdays, index: (int)weekday, paramName: nameof (weekday));

  /// <summary>
  ///   The intercalary cycle's name, such as <c>1st Sparking</c>.
  /// </summary>
  public static string GetName (this Intercalary intercalary)
    => ImperialNames.Find (names: ImperialNames.Intercalaries, index: (int)intercalary, paramName: nameof (intercalary));

  /// <summary>
  ///   The season's name, such as <c>Gálráhas</c>.
  /// </summary>
  public static string GetName (this Season season)
    => ImperialNames.Find (names: ImperialNames.Seasons, index: (int)season, paramName: nameof (season)).Name;

  /// <summary>
  ///   The name of the hour or watch.
  /// </summary>
  public static string GetName (this HourOrWatch hourOrWatch)
    => ImperialNames.Find (names: ImperialNames.HoursAndWatches, index: (int)hourOrWatch, paramName: nameof (hourOrWatch)).Name;

  /// <summary>
  ///   The three letters that stand in for the ideograph of the hour or watch.
  /// </summary>
  public static string GetToken (this HourOrWatch hourOrWatch)
    => ImperialNames.Find (names: ImperialNames.HoursAndWatches, index: (int)hourOrWatch, paramName: nameof (hourOrWatch)).Token;

  /// <summary>
  ///   The name of the moon's phase, such as <c>waxing crescent</c>.
  /// </summary>
  public static string GetName (this MoonPhaseName phase)
    => ImperialNames.Find (names: ImperialNames.MoonPhases, index: (int)phase, paramName: nameof (phase));

  private static T Find<T> (IReadOnlyList<T> names, int index, string paramName)
    => (index >= 0) && (index < names.Count)
         ? names[index]
         : throw new ArgumentOutOfRangeException (paramName: paramName, actualValue: index, message: "There is no such name.");
}
