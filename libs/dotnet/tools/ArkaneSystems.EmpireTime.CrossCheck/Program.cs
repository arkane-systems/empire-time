// Answers the cases of tools/cross_check/cross_check.py with the C# library.

using System.Text.Json;
using System.Text.Json.Nodes;
using ArkaneSystems.EmpireTime;

// JavaScript cannot hold Unix times beyond this exactly.
const long MaxUnixMilliseconds = (1L << 53) - 1 + ImperialConstants.EpochUnixMilliseconds;

while (Console.In.ReadLine () is { } line)
{
  JsonNode given = JsonNode.Parse (line)!;
  Console.Out.WriteLine (Answer (given)?.ToJsonString () ?? "null");
}

return;

static JsonNode? Answer (JsonNode given)
{
  if (given["moments"] is { } moments)
  {
    return Describe (ImperialInstant.FromMoments (moments.GetValue<long> ()));
  }

  if (given["unix_ms"] is { } milliseconds)
  {
    return ImperialInstant.FromUnixMilliseconds (milliseconds.GetValue<long> ()).Moments;
  }

  ImperialInstant instant;
  var             text = given["text"]!.GetValue<string> ();

  bool isAccepted = given["form"]!.GetValue<string> () switch
                    {
                      "long"      => ImperialInstant.TryParseLong (text: text, result: out instant),
                      "compact"   => ImperialInstant.TryParseCompact (text: text, result: out instant),
                      "weavetime" => ImperialInstant.TryParseWeavetime (text: text, result: out instant),
                      _           => throw new JsonException ("There is no such form."),
                    };

  return isAccepted ? instant.Moments : null;
}

// Everything about an instant, named as in the test vectors.
static JsonObject Describe (ImperialInstant instant)
{
  ImperialDate date         = instant.Date;
  ImperialTime time         = instant.Time;
  var          moon         = instant.ToMoonPhase ();
  long         milliseconds = instant.ToUnixMilliseconds ();

  return new JsonObject
         {
           ["moments"] = instant.Moments,
           ["unix_ms"] = Math.Abs (milliseconds) <= MaxUnixMilliseconds ? milliseconds : null,
           ["year"] = date.Year,
           ["day_of_year"] = date.DayOfYear,
           ["month"] = date.Month,
           ["day_of_month"] = date.DayOfMonth,
           ["intercalary"] = date.Intercalary?.GetName (),
           ["weekday"] = date.Weekday?.GetName (),
           ["week_of_year"] = date.WeekOfYear,
           ["week_of_month"] = date.WeekOfMonth,
           ["season"] = date.Season.GetName (),
           ["name"] = time.Name.GetName (),
           ["rising"] = time.IsRising,
           ["minute"] = time.Minute,
           ["pulse"] = time.Pulse,
           ["moment"] = time.Moment,
           ["long"] = instant.ToLongString (new LongFormatOptions { Weekday = true, MomentDigits = MomentDigitStyle.Turned }),
           ["long_minute"] = instant.ToLongString (new LongFormatOptions { Precision = TimePrecision.Minute }),
           ["compact"] = instant.ToCompactString (),
           ["compact_ascii"] = instant.ToCompactString (new SymbolOptions { Arrows = ArrowStyle.Ascii }),
           ["weavetime"] = instant.ToWeavetimeString (),
           ["weavetime_padded"] = instant.ToWeavetimeString (new WeavetimeFormatOptions { Padded = true }),
           ["underside_time"] = instant.ToUndersideTime ().ToString (),
           ["moon_age_moments"] = moon.AgeMoments,
           ["moon_phase"] = moon.Name.GetName (),
           ["moon_lit"] = moon.Lit,
         };
}
