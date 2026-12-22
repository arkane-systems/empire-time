using System.Globalization;
using System.Text.RegularExpressions;

namespace ArkaneSystems.EmpireTime;

/// <summary>
///   The three text forms: writing them, and reading them back.
/// </summary>
internal static partial class ImperialText
{
  private const string LetterDigits   = "0123456789AB";
  private const string TurnedDigits   = "0123456789↊↋";
  private const int    PulsesPerGroup = 1728;

  private static readonly (string Decomposed, string Composed)[] AcuteLetters =
  [
    ("a\u0301", "á"), ("e\u0301", "é"), ("i\u0301", "í"), ("o\u0301", "ó"), ("u\u0301", "ú"), ("y\u0301", "ý"),
  ];

  internal static string FormatTime (ImperialTime time, TimeFormatOptions? options)
  {
    options ??= new TimeFormatOptions ();

    var minutes = string.Create (provider: CultureInfo.InvariantCulture,
                                 handler:
                                 $"{time.Name.GetName ()}{ImperialText.Arrow (isRising: time.IsRising, options: options)}{time.Minute}");

    return options.Precision switch
           {
             TimePrecision.Minute => minutes,
             TimePrecision.Pulse  => string.Create (provider: CultureInfo.InvariantCulture, handler: $"{minutes}:{time.Pulse:00}"),
             TimePrecision.Moment => string.Create (provider: CultureInfo.InvariantCulture,
                                                    handler:
                                                    $"{minutes}:{time.Pulse:00}.{ImperialText.MomentDigit (moment: time.Moment, options: options)}"),
             _ => throw new ArgumentOutOfRangeException (paramName: nameof (options),
                                                         actualValue: options.Precision,
                                                         message: "There is no such precision."),
           };
  }

  internal static string FormatDate (ImperialDate date)
    => date.Intercalary is { } intercalary
         ? string.Create (provider: CultureInfo.InvariantCulture, handler: $"{date.Year}, {intercalary.GetName ()}")
         : string.Create (provider: CultureInfo.InvariantCulture,
                          handler: $"{date.Year}, {ImperialNames.Months[date.Month!.Value - 1].Name} {date.DayOfMonth}");

  internal static string FormatLong (ImperialInstant instant, LongFormatOptions? options)
  {
    ImperialDate date    = instant.Date;
    string       weekday = options is { Weekday: true } && date.Weekday is { } value ? $", {value.GetName ()}" : "";

    return $"{ImperialText.FormatDate (date)}{weekday}, {ImperialText.FormatTime (time: instant.Time, options: options)}";
  }

  internal static string FormatCompact (ImperialInstant instant, SymbolOptions? options)
  {
    options ??= new SymbolOptions ();

    ImperialDate date   = instant.Date;
    ImperialTime time   = instant.Time;
    string       arrow  = ImperialText.Arrow (isRising: time.IsRising, options: options);
    char         moment = ImperialText.MomentDigit (moment: time.Moment, options: options);

    return string.Create (provider: CultureInfo.InvariantCulture,
                          handler:
                          $"{date.Year}:{date.DayOfYear:000}:{time.Name.GetToken ()}{arrow}{time.Minute:00}:{time.Pulse:00}.{moment}");
  }

  internal static string FormatWeavetime (ImperialInstant instant, WeavetimeFormatOptions? options)
  {
    long   pulses = FloorMath.DivRem (dividend: instant.Moments, divisor: ImperialConstants.MomentsPerPulse).Quotient;
    string sign   = pulses < 0 ? "-" : "";

    (long kilopulses, long ones)  = Math.DivRem (left: Math.Abs (pulses), right: ImperialText.PulsesPerGroup);
    (long megapulses, long kilos) = Math.DivRem (left: kilopulses,        right: ImperialText.PulsesPerGroup);
    (long gigapulses, long megas) = Math.DivRem (left: megapulses,        right: ImperialText.PulsesPerGroup);
    var first = gigapulses.ToString (format: options is { Padded: true } ? "0000" : "0", provider: CultureInfo.InvariantCulture);

    return string.Create (provider: CultureInfo.InvariantCulture, handler: $"{sign}{first}.{megas:0000}.{kilos:0000}.{ones:0000}");
  }

  /// <summary>
  ///   Read the long form, or give <see langword="null" /> if it is not in that form or there is no such date or time.
  /// </summary>
  internal static ImperialInstant? ParseLong (string text)
  {
    Match match = ImperialText.LongForm ().Match (ImperialText.Normalise (text));

    if (!match.Success || ImperialText.LongDate (match) is not { } date)
    {
      return null;
    }

    Group weekday = match.Groups["weekday"];

    if (weekday.Success && (weekday.Value != date.Weekday?.GetName ()))
    {
      return null;
    }

    return ImperialText.InstantAt (date: date,
                                   name: ImperialText.IndexOf (items: ImperialNames.HoursAndWatches,
                                                               isWanted: hour => hour.Name == match.Groups["name"].Value),
                                   match: match);
  }

  /// <summary>
  ///   Read the compact form, or give <see langword="null" /> if it is not in that form or there is no such date or time.
  /// </summary>
  internal static ImperialInstant? ParseCompact (string text)
  {
    Match match = ImperialText.CompactForm ().Match (text);

    if (!match.Success                                                 ||
        ImperialText.Number (match.Groups["year"]) is not { } year     ||
        ImperialText.Number (match.Groups["day"]) is not { } dayOfYear ||
        !ImperialDate.Exists (year: year, dayOfYear: dayOfYear))
    {
      return null;
    }

    return ImperialText.InstantAt (date: ImperialDate.FromDayOfYear (year: year, dayOfYear: dayOfYear),
                                   name: ImperialText.IndexOf (items: ImperialNames.HoursAndWatches,
                                                               isWanted: hour => hour.Token == match.Groups["token"].Value),
                                   match: match);
  }

  /// <summary>
  ///   Read weavetime, or give <see langword="null" /> if it is not in that form or is out of range.
  /// </summary>
  internal static ImperialInstant? ParseWeavetime (string text)
  {
    Match match = ImperialText.WeavetimeForm ().Match (text);

    if (!match.Success || ImperialText.Number (match.Groups["first"]) is not { } first)
    {
      return null;
    }

    // The first group fits an int, so the whole count fits easily.
    Int128 pulses = first;

    foreach (Capture group in match.Groups["group"].Captures)
    {
      int value = int.Parse (s: group.ValueSpan, style: NumberStyles.None, provider: CultureInfo.InvariantCulture);

      if (value >= ImperialText.PulsesPerGroup)
      {
        return null;
      }

      pulses = pulses * ImperialText.PulsesPerGroup + value;
    }

    bool isNegative = match.Groups["sign"].Length > 0;

    return isNegative && (pulses == 0)
             ? null
             : ImperialInstant.TryCreate ((isNegative ? -pulses : pulses) * ImperialConstants.MomentsPerPulse);
  }

  private static string Arrow (bool isRising, SymbolOptions options)
    => options.Arrows switch
       {
         ArrowStyle.Unicode => isRising ? "←" : "→",
         ArrowStyle.Ascii   => isRising ? "+" : "-",
         _ => throw new ArgumentOutOfRangeException (paramName: nameof (options),
                                                     actualValue: options.Arrows,
                                                     message: "There is no such style of arrow."),
       };

  private static char MomentDigit (int moment, SymbolOptions options)
    => options.MomentDigits switch
       {
         MomentDigitStyle.Letters => ImperialText.LetterDigits[moment],
         MomentDigitStyle.Turned  => ImperialText.TurnedDigits[moment],
         _ => throw new ArgumentOutOfRangeException (paramName: nameof (options),
                                                     actualValue: options.MomentDigits,
                                                     message: "There is no such style of digit."),
       };

  // Compose accented letters, and make any apostrophe straight.
  //
  // This is what Unicode normalisation does to the letters that the names use. string.Normalize would do it too, but not
  // where .NET runs without ICU, as it often does in containers: there it leaves such text as it is, without complaint.
  private static string Normalise (string text)
  {
    if (text.AsSpan ().IndexOfAny (value0: '\u0301', value1: '\u0341') >= 0)
    {
      text = text.Replace (oldChar: '\u0341', newChar: '\u0301');

      foreach ((string decomposed, string composed) in ImperialText.AcuteLetters)
      {
        text = text.Replace (oldValue: decomposed, newValue: composed);
      }
    }

    return text.Replace (oldChar: '’', newChar: '\'');
  }

  // The date in the long form, or null if there is none such.
  private static ImperialDate? LongDate (Match match)
  {
    if (ImperialText.Number (match.Groups["year"]) is not { } year || !ImperialDate.IsYearInRange (year))
    {
      return null;
    }

    string name = match.Groups["date"].Value;
    Group  day  = match.Groups["day"];

    if (!day.Success)
    {
      return ImperialText.IndexOf (items: ImperialNames.Intercalaries, isWanted: candidate => candidate == name) is { } index &&
             ImperialDate.Exists (year: year, intercalary: (Intercalary)index)
               ? ImperialDate.FromIntercalary (year: year, intercalary: (Intercalary)index)
               : null;
    }

    return ImperialText.IndexOf (items: ImperialNames.Months, isWanted: candidate => candidate.Name == name) is { } monthIndex &&
           ImperialText.Number (day) is { } dayOfMonth and >= 1 and <= ImperialDate.DaysPerMonth
             ? ImperialDate.FromMonthAndDay (year: year, month: monthIndex + 1, dayOfMonth: dayOfMonth)
             : null;
  }

  // The instant at the time of day in a match, or null if there is no such time.
  private static ImperialInstant? InstantAt (ImperialDate date, int? name, Match match)
  {
    if (name is not { } index || ImperialText.Number (match.Groups["minute"]) is not { } minute)
    {
      return null;
    }

    Group pulseGroup  = match.Groups["pulse"];
    Group momentGroup = match.Groups["moment"];
    var   hourOrWatch = (HourOrWatch)index;
    bool  isRising    = match.Groups["arrow"].Value is "←" or "+";
    int   pulse       = ImperialText.Number (pulseGroup) ?? 0;
    int   moment      = momentGroup.Success ? ImperialText.MomentOf (momentGroup.Value[0]) : 0;

    return ImperialTime.Exists (name: hourOrWatch, isRising: isRising, minute: minute, pulse: pulse)
             ? ImperialInstant.TryFromDate (date: date,
                                            time: new ImperialTime (name: hourOrWatch,
                                                                    isRising: isRising,
                                                                    minute: minute,
                                                                    pulse: pulse,
                                                                    moment: moment))
             : null;
  }

  private static int MomentOf (char digit)
  {
    int turned = ImperialText.TurnedDigits.IndexOf (digit);

    return turned >= 0 ? turned : ImperialText.LetterDigits.IndexOf (char.ToUpperInvariant (digit));
  }

  private static int? IndexOf<T> (IReadOnlyList<T> items, Func<T, bool> isWanted)
  {
    for (var index = 0; index < items.Count; index++)
    {
      if (isWanted (items[index]))
      {
        return index;
      }
    }

    return null;
  }

  // Null when the group is missing, or the number is too large to be anything in the calendar.
  private static int? Number (Group group)
    => int.TryParse (s: group.ValueSpan,
                     style: NumberStyles.AllowLeadingSign,
                     provider: CultureInfo.InvariantCulture,
                     result: out int value)
         ? value
         : null;

  // In these, [0-9] and not \d, which takes digits of every script; and \z, not $, which allows a line end after it.

  [GeneratedRegex (pattern: """
                            \A(?<year>0|-?[1-9][0-9]*),[ ]
                            (?<date>[^,]+?)([ ](?<day>0|[1-9][0-9]*))?,[ ]
                            ((?<weekday>[^,]+),[ ])?
                            (?<name>[^,←→+-]+)(?<arrow>[←→+-])(?<minute>0|[1-9][0-9]*)
                            (:(?<pulse>[0-9]{2})(\.(?<moment>[0-9ABab↊↋]))?)?\z
                            """,
                   options: RegexOptions.ExplicitCapture | RegexOptions.CultureInvariant | RegexOptions.IgnorePatternWhitespace)]
  private static partial Regex LongForm ();

  [GeneratedRegex (pattern: """
                            \A(?<year>0|-?[1-9][0-9]*):(?<day>[0-9]{3}):
                            (?<token>[A-Z]{3})(?<arrow>[←→+-])(?<minute>[0-9]{2})
                            :(?<pulse>[0-9]{2})\.(?<moment>[0-9ABab↊↋])\z
                            """,
                   options: RegexOptions.ExplicitCapture | RegexOptions.CultureInvariant | RegexOptions.IgnorePatternWhitespace)]
  private static partial Regex CompactForm ();

  [GeneratedRegex (pattern: @"\A(?<sign>-?)(?<first>0|[1-9][0-9]*|[0-9]{4})(\.(?<group>[0-9]{4})){3}\z",
                   options: RegexOptions.ExplicitCapture | RegexOptions.CultureInvariant)]
  private static partial Regex WeavetimeForm ();
}
