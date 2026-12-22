using System.Globalization;
using System.Text;

namespace ArkaneSystems.EmpireTime.Tests;

public class TextTests
{
  private static readonly ImperialInstant Falling = ImperialInstant.ParseLong ("8161, Telenith 26, Sunheight→3:07.B");
  private static readonly ImperialInstant Rising  = ImperialInstant.ParseLong ("8161, Telenith 26, Restful←40:00.A");

  // By number, since some of the strings differ only in ways that test names do not show.
  public static TheoryData<int> ValidText => new (Enumerable.Range (start: 0, count: Vectors.Shared.ValidText.Count));

  [Fact]
  public void EveryFormReadsBack ()
    => Assert.All (collection: Vectors.Shared.Instants,
                   action: vector =>
                           {
                             ExpectedInstant expected = vector.Expected;
                             ImperialInstant instant  = ImperialInstant.FromMoments (expected.Moments);

                             Assert.Equal (expected: instant, actual: ImperialInstant.ParseLong (expected.Long));
                             Assert.Equal (expected: instant, actual: ImperialInstant.ParseLong (expected.LongWeekday));
                             Assert.Equal (expected: instant, actual: ImperialInstant.ParseCompact (expected.Compact));
                             Assert.Equal (expected: instant, actual: ImperialInstant.ParseCompact (expected.CompactAscii));

                             ImperialInstant pulse = instant.AddMoments (-expected.Moment);

                             Assert.Equal (expected: pulse, actual: ImperialInstant.ParseWeavetime (expected.Weavetime));
                             Assert.Equal (expected: pulse,
                                           actual: ImperialInstant.ParseWeavetime (expected.WeavetimePadded));
                           });

  [Theory]
  [MemberData (nameof (TextTests.ValidText))]
  public void AcceptsWhatItMust (int index)
  {
    (string format, string text, long moments, string note) = Vectors.Shared.ValidText[index];

    Assert.True (condition: TextTests.TryParse (format: format, text: text, result: out ImperialInstant instant),
                 userMessage: note);
    Assert.Equal (expected: moments, actual: instant.Moments);
  }

  [Theory]
  [InlineData ("long")]
  [InlineData ("compact")]
  [InlineData ("weavetime")]
  public void RefusesWhatItMust (string format)
  {
    IReadOnlyList<string> texts = format switch
                                  {
                                    "long"    => Vectors.Shared.InvalidLong,
                                    "compact" => Vectors.Shared.InvalidCompact,
                                    _         => Vectors.Shared.InvalidWeavetime,
                                  };

    Assert.NotEmpty (texts);
    Assert.All (collection: texts,
                action: text =>
                        {
                          Assert.False (TextTests.TryParse (format: format, text: text, result: out ImperialInstant instant));
                          Assert.Equal (expected: default (ImperialInstant), actual: instant);
                          Assert.Throws<FormatException> (() => TextTests.Parse (format: format, text: text));
                        });
  }

  [Fact]
  public void RefusesValuesBeyondItsRange ()
  {
    var huge = new string (c: '9', count: 400);

    foreach (string year in new[] { "20000000", "-20000000", "2147483648", "9223372036854775808", huge, $"-{huge}" })
    {
      Assert.False (ImperialInstant.TryParseCompact (text: $"{year}:001:MST←00:00.0", result: out _));
      Assert.False (ImperialInstant.TryParseLong (text: $"{year}, Yearsdawn Day, Mistful←0", result: out _));
      Assert.False (ImperialInstant.TryParseWeavetime (text: $"{year}.0000.0000.0000", result: out _));
    }

    Assert.False (ImperialInstant.TryParseLong (text: $"8161, Telenith {huge}, Sunheight→34", result: out _));
    Assert.False (ImperialInstant.TryParseLong (text: $"8161, Telenith 26, Sunheight→{huge}", result: out _));
  }

  [Fact]
  public void ReadsTheEndsOfItsRange ()
  {
    foreach (ImperialInstant end in new[] { ImperialInstant.MinValue, ImperialInstant.MaxValue })
    {
      Assert.Equal (expected: end, actual: ImperialInstant.ParseLong (end.ToString ()));
      Assert.Equal (expected: end, actual: ImperialInstant.ParseCompact (end.ToCompactString ()));
    }

    // The last instant is followed, in the same cycle, by times that are out of range.
    ImperialDate date = ImperialInstant.MaxValue.Date;

    Assert.False (ImperialInstant.TryParseCompact (text: $"{date.Year}:{date.DayOfYear:000}:FDN→01:71.B", result: out _));
  }

  [Fact]
  public void NullIsNotText ()
  {
    Assert.False (ImperialInstant.TryParseLong (text: null, result: out _));
    Assert.False (ImperialInstant.TryParseCompact (text: null, result: out _));
    Assert.False (ImperialInstant.TryParseWeavetime (text: null, result: out _));
    Assert.Throws<ArgumentNullException> (() => ImperialInstant.ParseLong (null!));
    Assert.Throws<ArgumentNullException> (() => ImperialInstant.ParseCompact (null!));
    Assert.Throws<ArgumentNullException> (() => ImperialInstant.ParseWeavetime (null!));
  }

  [Fact]
  public void EveryMonthReadsWithItsAccentsApart ()
    => Assert.All (collection: ImperialNames.Months,
                   action: month =>
                           {
                             // Done by hand, since string.Normalize needs ICU.
                             string apart = month.Name.Replace (oldValue: "á", newValue: "a\u0301")
                                                 .Replace (oldValue: "é", newValue: "e\u0301")
                                                 .Replace (oldValue: "ú", newValue: "u\u0301");

                             Assert.All (collection: apart.Where (letter => letter > 'z'),
                                         action: letter => Assert.Equal (expected: '\u0301',
                                                                         actual: letter));
                             Assert.Equal (expected: ImperialInstant.ParseLong ($"8161, {month.Name} 1, Mistful←0"),
                                           actual: ImperialInstant.ParseLong ($"8161, {apart} 1, Mistful←0"));
                           });

  [Fact]
  public void BrokenUnicodeIsRefused ()
    => Assert.False (ImperialInstant.TryParseLong (text: "8161, Telenith 26, \ud800→34:55.4", result: out _));

  [Fact]
  public void ArrowsAndDigitsAreChosenIndependently ()
  {
    var ascii  = new LongFormatOptions { Arrows       = ArrowStyle.Ascii };
    var turned = new LongFormatOptions { MomentDigits = MomentDigitStyle.Turned };
    var both   = new LongFormatOptions { Arrows       = ArrowStyle.Ascii, MomentDigits = MomentDigitStyle.Turned };

    Assert.Equal (expected: "8161:164:SHT-03:07.B",               actual: TextTests.Falling.ToCompactString (ascii));
    Assert.Equal (expected: "8161:164:SHT→03:07.↋",               actual: TextTests.Falling.ToCompactString (turned));
    Assert.Equal (expected: "8161:164:RST+40:00.↊",               actual: TextTests.Rising.ToCompactString (both));
    Assert.Equal (expected: "8161, Telenith 26, Restful+40:00.↊", actual: TextTests.Rising.ToLongString (both));
  }

  [Fact]
  public void SmallerUnitsAreCutOffWithoutRounding ()
  {
    Assert.Equal (expected: "8161, Telenith 26, Sunheight→3:07",
                  actual: TextTests.Falling.ToLongString (new LongFormatOptions { Precision = TimePrecision.Pulse }));
    Assert.Equal (expected: "8161, Telenith 26, Sulamis, Sunheight-3",
                  actual: TextTests.Falling.ToLongString (new LongFormatOptions
                                                          {
                                                            Precision = TimePrecision.Minute,
                                                            Weekday   = true,
                                                            Arrows    = ArrowStyle.Ascii,
                                                          }));

    var lastOfMinute = new ImperialTime (name: HourOrWatch.Mistful, isRising: true, minute: 0, pulse: 71, moment: 11);

    Assert.Equal (expected: "Mistful←0",
                  actual: lastOfMinute.ToLongString (new TimeFormatOptions { Precision = TimePrecision.Minute }));
  }

  [Fact]
  public void OptionsThatDoNotExistAreRefused ()
  {
    Assert.Throws<ArgumentOutOfRangeException> (() => TextTests.Falling.ToCompactString (new SymbolOptions
                                                                                         {
                                                                                           Arrows = (ArrowStyle)2,
                                                                                         }));
    Assert.Throws<ArgumentOutOfRangeException> (() => TextTests.Falling.ToCompactString (new SymbolOptions
                                                                                         {
                                                                                           MomentDigits = (MomentDigitStyle)2,
                                                                                         }));
    Assert.Throws<ArgumentOutOfRangeException> (() => TextTests.Falling.ToLongString (new LongFormatOptions
                                                                                      {
                                                                                        Precision = (TimePrecision)3,
                                                                                      }));
  }

  [Fact]
  public void EverythingWritesItselfPlainly ()
  {
    Assert.Equal (expected: "8161, Telenith 26, Sunheight→3:07.B", actual: TextTests.Falling.ToString ());
    Assert.Equal (expected: "8161, Telenith 26",                   actual: TextTests.Falling.Date.ToString ());
    Assert.Equal (expected: "8163, Calibration Day",
                  actual: ImperialDate.FromIntercalary (year: 8163, intercalary: Intercalary.CalibrationDay).ToString ());
    Assert.Equal (expected: "Sunheight→3:07.B", actual: TextTests.Falling.Time.ToString ());
  }

  [Fact]
  public void PaddedWeavetimeSorts ()
  {
    string[] texts = new[] { 0, 9, 10, 99, 1000 }
                    .Select (gigapulses => ImperialInstant.ParseWeavetime ($"{gigapulses}.0000.0000.0001")
                                                          .ToWeavetimeString (new WeavetimeFormatOptions { Padded = true }))
                    .ToArray ();

    Assert.Equal (expected: "0009.0000.0000.0001", actual: texts[1]);
    Assert.Equal (expected: texts,                 actual: texts.Order (StringComparer.Ordinal));
  }

  [Fact]
  public void TheMachinesCultureMakesNoDifference ()
  {
    CultureInfo before = CultureInfo.CurrentCulture;

    // A culture with a minus sign, digits and separators unlike any of ours.
    var strange = (CultureInfo)CultureInfo.InvariantCulture.Clone ();
    strange.NumberFormat.NegativeSign         = "~";
    strange.NumberFormat.NumberGroupSeparator = "'";

    try
    {
      CultureInfo.CurrentCulture = strange;

      const string Text = "-2, Pérúnmot 27, Foredawn→1:71.B";

      Assert.Equal (expected: Text,                actual: ImperialInstant.ParseLong (Text).ToString ());
      Assert.Equal (expected: "-0.0000.0000.0001", actual: ImperialInstant.FromMoments (-1).ToWeavetimeString ());
      Assert.Equal (expected: -1,                  actual: ImperialInstant.ParseCompact ("-1:333:FDN→01:71.B").Moments);
    }
    finally
    {
      CultureInfo.CurrentCulture = before;
    }
  }

  [Fact]
  public void AWideSampleSurvivesEveryFormAndChoiceOfSymbols ()
  {
    long first = ImperialInstant.FromDate (ImperialDate.FromDayOfYear (year: -100, dayOfYear: 1)).Moments;
    long last  = ImperialInstant.FromDate (ImperialDate.FromDayOfYear (year: 9001, dayOfYear: 1)).Moments;

    LongFormatOptions[] choices =
    [
      .. from arrows in Enum.GetValues<ArrowStyle> ()
         from digits in Enum.GetValues<MomentDigitStyle> ()
         from weekday in new[] { false, true }
         select new LongFormatOptions { Arrows = arrows, MomentDigits = digits, Weekday = weekday },
    ];

    // A prime step, so that the sample falls on every kind of day and time.
    for (long moments = first; moments < last; moments += 104_729_011)
    {
      ImperialInstant instant = ImperialInstant.FromMoments (moments);

      foreach (LongFormatOptions options in choices)
      {
        string text = instant.ToLongString (options);

        Assert.Equal (expected: instant, actual: ImperialInstant.ParseLong (text));
        Assert.Equal (expected: instant, actual: ImperialInstant.ParseLong (text.Normalize (NormalizationForm.FormD)));
        Assert.Equal (expected: instant, actual: ImperialInstant.ParseCompact (instant.ToCompactString (options)));
      }
    }
  }

  private static bool TryParse (string format, string text, out ImperialInstant result)
    => format switch
       {
         "long"      => ImperialInstant.TryParseLong (text: text, result: out result),
         "compact"   => ImperialInstant.TryParseCompact (text: text, result: out result),
         "weavetime" => ImperialInstant.TryParseWeavetime (text: text, result: out result),
         _           => throw new ArgumentException (message: "There is no such format.", paramName: nameof (format)),
       };

  private static ImperialInstant Parse (string format, string text)
    => format switch
       {
         "long"      => ImperialInstant.ParseLong (text),
         "compact"   => ImperialInstant.ParseCompact (text),
         "weavetime" => ImperialInstant.ParseWeavetime (text),
         _           => throw new ArgumentException (message: "There is no such format.", paramName: nameof (format)),
       };
}
