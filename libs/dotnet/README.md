# ArkaneSystems.EmpireTime

Time and dates as they are kept in the Empire of the Star, from the
Associated Worlds setting. For .NET 10, with no dependencies.

```
dotnet add package ArkaneSystems.EmpireTime
```

```csharp
using ArkaneSystems.EmpireTime;

ImperialInstant now = ImperialInstant.Now;

Console.WriteLine (now);                // like 8161, Telenith 26, Sunheight→34:55.4
Console.WriteLine (now.Date.Season);    // like Summer

var midyear = ImperialInstant.FromDate (ImperialDate.FromIntercalary (8161, Intercalary.MidyearsDay));

midyear.ToDateTimeOffset ();            // 2026-12-25T15:04:33Z
midyear.AddCycles (1).Date.Intercalary; // Intercalary.SecondPeriast
```

There are three text forms. Each can be read back, with `Parse…` or `TryParse…`.

```csharp
ImperialInstant instant = ImperialInstant.ParseLong ("8161, Telenith 26, Sunheight→34:55.4");

instant.ToLongString (new LongFormatOptions { Weekday = true, Precision = TimePrecision.Minute });
                                        // 8161, Telenith 26, Sulamis, Sunheight→34
instant.ToCompactString (new SymbolOptions { Arrows = ArrowStyle.Ascii });
                                        // 8161:164:SHT-34:55.4
instant.ToWeavetimeString ();           // 65.1022.1168.1063

instant.ToUndersideTime ();             // Restful→34:55.4
instant.ToMoonPhase ().Name;            // MoonPhaseName.New
```

- The arrow points **towards** the name on its left (`←`, or `+`) while minutes
  rise, and **away** from it (`→`, or `-`) while they fall. Rising minutes
  count up and falling minutes count down. Pulses and moments always count up.
- An instant counts whole moments, about 62.7 ms each, since the Harmonious
  Epoch. Going from a `DateTimeOffset` to an instant and back can give a time
  up to a moment earlier.
- `DateTimeOffset` holds only the years 1 to 9999. For an instant outside them,
  which includes the epoch, `ToDateTimeOffset` throws; `ToUnixMilliseconds`
  always works.

How it all works is in the
[specification](https://github.com/arkane-systems/empire-time/blob/master/spec/empire-time-spec.md).

## Licence

The code is under the MIT licence. The setting, with its calendar and names, is
© Alistair Young; showing Imperial time with this library needs no further
permission.
