# The libraries, side by side

What each library offers, and what it is called in each language. The rules
behind it are in the [specification](../spec/empire-time-spec.md).

The names are the same, in each language's own casing. Where the shape
differs, it is to follow the language's customs, and the table says how. A
change here is a change to all three.

## The shape of it

Three ideas, the same everywhere:

- An **instant** is a count of whole moments since the Harmonious Epoch.
- Its **date** has a year, day of the year, month, weekday and so on.
- Its **time** has an hour or watch, rising or falling, minute, pulse and
  moment.

In TypeScript the date and time come as one plain object, easy to take apart.
In C# and Python they are two small immutable types, each checked when it is
made, so one that exists is always valid.

## The instant

`ImperialInstant` in all three.

| | TypeScript | C# | Python |
|---|---|---|---|
| Now | `ImperialInstant.now()` | `ImperialInstant.Now` | `ImperialInstant.now()` |
| From the platform's time | `fromDate(date)` | `FromDateTimeOffset(value)` | `from_datetime(value)`, aware only |
| From Unix milliseconds | `fromUnixMilliseconds(n)` | `FromUnixMilliseconds(n)` | `from_unix_milliseconds(n)` |
| From moments | `fromMoments(n)` | `FromMoments(n)` | `from_moments(n)` |
| From a date and time | `fromFields({ … })` | `FromDate(date, time)` | `from_date(date, time)` |
| Moments since the epoch | `.moments` | `.Moments` | `.moments` |
| Cycles since the epoch | `.cycle` | `.Cycle` | `.cycle` |
| Date and time | `toFields()` | `.Date`, `.Time` | `.date`, `.time` |
| To the platform's time | `toDate()` | `ToDateTimeOffset()`, in UTC | `to_datetime()`, in UTC |
| To Unix milliseconds | `toUnixMilliseconds()` | `ToUnixMilliseconds()` | `to_unix_milliseconds()` |
| Add cycles | `addCycles(n)` | `AddCycles(n)` | `add_cycles(n)` |
| Add moments | `addMoments(n)` | `AddMoments(n)` | `add_moments(n)` |
| Difference, in moments | `momentsSince(other)` | `MomentsSince(other)` | `moments_since(other)` |
| Same instant | `equals(other)` | `==`, `Equals` | `==` |
| Order | `<`, `>`, `compare(a, b)` | `<`, `>`, `CompareTo` | `<`, `>` |
| Earliest and latest | `MIN`, `MAX` | `MinValue`, `MaxValue` | `MIN`, `MAX` |
| Underside time | `toUndersideTime()` | `ToUndersideTime()` | `to_underside_time()` |
| Seléne's phase | `toMoonPhase()` | `ToMoonPhase()` | `to_moon_phase()` |

Leaving out the time means dawn, when the cycle begins.

## The date and time

A date can be given by day of the year, by month and day, or by the name of
an intercalary cycle. In TypeScript these are fields given to `fromFields`.

| | TypeScript | C# | Python |
|---|---|---|---|
| By day of the year | `{ year, dayOfYear }` | `ImperialDate.FromDayOfYear` | `ImperialDate.from_day_of_year` |
| By month and day | `{ year, month, dayOfMonth }` | `ImperialDate.FromMonthAndDay` | `ImperialDate.from_month_and_day` |
| By intercalary | `{ year, intercalary }` | `ImperialDate.FromIntercalary` | `ImperialDate.from_intercalary` |
| A time | `{ name, rising, minute, pulse, moment }` | `new ImperialTime (…)` | `ImperialTime(…)` |

The fields, named here as in TypeScript, are `year`, `dayOfYear`, `month`,
`dayOfMonth`, `intercalary`, `weekday`, `weekOfYear`, `weekOfMonth` and
`season` for the date, and `name`, `rising`, `minute`, `pulse` and `moment`
for the time. C# says `IsRising`. A field that a date does not have is `null`,
or `None`.

Weekdays, intercalaries, seasons, hours and phases of the moon are strings in
TypeScript, limited by their types to the real ones. In C# and Python they are
enumerations. Members keep the spec's names where those can be typed plainly
(`Weekday.Amphimis`, `Weekday.AMPHIMIS`). Seasons go by their English names
(`Season.Winter`), and ordinals are spelt out (`Intercalary.FirstSparking`).

## Names

Every name, in order, with what goes with it.

| | TypeScript | C#, in `ImperialNames` | Python |
|---|---|---|---|
| Months: name, meaning | `MONTHS` | `Months` | `MONTHS` |
| Weekdays | `WEEKDAYS` | `Weekdays` | `Weekday` |
| Intercalaries | `INTERCALARIES` | `Intercalaries` | `Intercalary` |
| Seasons: name, English, element | `SEASONS` | `Seasons` | `Season` |
| Hours: name, token | `HOURS` | `Hours` | `HOURS` |
| Watches: name, token | `WATCHES` | `Watches` | `WATCHES` |
| Phases of the moon | `MOON_PHASES` | `MoonPhases` | `MoonPhaseName` |

In Python the enumerations carry their own names: `Season.WINTER.label` is
`Gálráhas`. In C# the extension method `GetName ()` gives them.

## Text

| | TypeScript | C# | Python |
|---|---|---|---|
| Long form | `toLongString(options)` | `ToLongString (options)` | `to_long_string(…)` |
| Compact form | `toCompactString(options)` | `ToCompactString (options)` | `to_compact_string(…)` |
| Weavetime | `toWeavetimeString(options)` | `ToWeavetimeString (options)` | `to_weavetime_string(…)` |
| A time by itself | `formatTime(time, options)` | `time.ToLongString (options)` | `time.to_long_string(…)` |
| Read the long form | `parseLong(text)` | `ParseLong`, `TryParseLong` | `parse_long(text)` |
| Read the compact form | `parseCompact(text)` | `ParseCompact`, `TryParseCompact` | `parse_compact(text)` |
| Read weavetime | `parseWeavetime(text)` | `ParseWeavetime`, `TryParseWeavetime` | `parse_weavetime(text)` |

Plain conversion to a string (`toString`, `ToString`, `str`) gives the complete
long form.

Options are an object in TypeScript, a record in C# and keyword arguments in
Python:

| Option | Values, default first | Used by |
|---|---|---|
| `arrows` | `unicode`, `ascii` | long, compact |
| `momentDigits` | `letters`, `turned` | long, compact |
| `precision` | `moment`, `pulse`, `minute` | long |
| `weekday` | false, true | long, but not a time by itself |
| `padded` | false, true | weavetime |

## The moon

`MoonPhase` has a `name`, the `ageMoments` since the new moon, the `phase` from
0 to 1, and the fraction `lit`.

## Years and constants

`isLeapYear(year)`, `daysInYear(year)` and `yearStart(year)`, the last in cycles
from the epoch. They are functions in TypeScript and Python, and methods of
`HarmoniousCalendar` in C#.

The constants are `EPOCH_UNIX_MILLISECONDS`, `MILLISECONDS_PER_CYCLE`,
`MINUTES_PER_HOUR`, `MINUTES_PER_WATCH`, `MOMENTS_PER_CYCLE`,
`MOMENTS_PER_MINUTE`, `MOMENTS_PER_PULSE`, `PULSES_PER_MINUTE`,
`MOMENTS_PER_LUNATION` and `FULL_MOON_REFERENCE_MOMENTS`. In C# they are in
`ImperialConstants`, in its own casing.

## Range

Every library covers the same instants: those whose count of moments is within
JavaScript's safe integers, 2⁵³ - 1 either way, or about 18 million years. C#
and Python could hold more, but then the same text would be good in one
library and refused in another.

A platform's own type may cover less. Converting an instant that it cannot hold
fails, and is never clamped.

## When something is wrong

| | TypeScript | C# | Python |
|---|---|---|---|
| No such date, time or instant | `RangeError` | `ArgumentOutOfRangeException` | `ValueError` |
| An instant that the platform's type cannot hold | `RangeError` | `InvalidOperationException` | `OverflowError` |
| Text in the wrong form | `SyntaxError` | `FormatException` | `ValueError` |
| Text in the right form, for no such date or time | `RangeError` | `FormatException` | `ValueError` |
