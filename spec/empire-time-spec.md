# Empire Time: specification

Version 1.0, 2026-12-22. © Alistair Young. This document is not covered by the MIT licence of the code beside it.

This describes how time and dates are kept in the Empire of the Star, precisely enough to build libraries and a clock from. `test-vectors.json` holds the expected results that every library must reproduce. `generate_vectors.py` regenerates that file and is a convenience only; where it disagrees with this document, this document wins.

Rules marked **[project]** were settled for this project rather than taken from published canon.

## 1. The model

- Imperial Standard Time (IST) runs at its true rate. It is not stretched to fit the Earth day, so Imperial dawn falls two hours later by an Earth clock each Earth day.
- IST is the natural time of Upperside Eliéra. There are no time zones and no daylight saving.
- Everything derives from one number: time elapsed since the Harmonious Epoch, which is dawn on Yearsdawn Day of Year Zero.

### 1.1 Units

| Unit | Definition | Earth time |
|---|---|---|
| Moment | 1/12 pulse | about 62.7 ms |
| Pulse | base unit | 325/432 s exactly, about 0.7523 s |
| Minute | 72 pulses | about 54.17 s |
| Hour (day only) | 72 minutes | 65 min |
| Watch (night only) | 144 minutes | 130 min |
| Day, or night | 12 hours, or 6 watches | 13 h |
| Cycle | 1 day and 1 night; 124,416 pulses; 1,492,992 moments | 26 h (93,600 s) exactly |

Secondary units, for display or prose only: blink (6 pulses), breath (18 pulses), segment (6 minutes), period (18 minutes), span (36 minutes), interval (6 hours or 3 watches).

"Day" means the hours of light. The full rotation is a "cycle".

### 1.2 Link to Earth time [project]

| | Unix time | UTC |
|---|---|---|
| Anchor: dawn, 8161 Midyear's Day | 1,798,211,073 s | 2026-12-25T15:04:33Z |
| Harmonious Epoch | -252,815,036,127 s | 12 August 6043 BC, 01:04:33 (proleptic Gregorian) |

The epoch is the normative value. It lies 2,720,227 cycles before the anchor.

Unix time is treated as a uniform count of seconds. Leap seconds are ignored, both Earth's and the Empire's.

### 1.3 Conversion

Use exact integer arithmetic, and floor division throughout so that dates before the epoch work.

```
elapsed_ms       = unix_ms - (-252815036127000)
cycle_number     = floor(elapsed_ms / 93600000)
ms_in_cycle      = elapsed_ms - cycle_number * 93600000
moment_in_cycle  = floor(ms_in_cycle * 648 / 40625)
```

Splitting off the cycle first keeps every intermediate value within a JavaScript `Number`. Multiplying the full elapsed time does not. Higher-resolution sources (.NET ticks, Python nanoseconds) should use the equivalent exact ratio, 5184/325 moments per second.

In JavaScript, C# and similar languages, `/` and `%` on negative integers do not floor. Handle this explicitly.

Going the other way, return the earliest representable instant inside the moment:

```
unix_ms = -252815036127000 + cycle_number * 93600000 + ceil(moment_in_cycle * 40625 / 648)
```

Rounding up guarantees that converting there and back gives the same moment.

## 2. The Harmonious Calendar

### 2.1 Years

- Years are numbered on a plain number line: ..., -2, -1, 0, 1, 2, ... Year Zero is a real year.
- A normal year has 333 cycles and a leap year 334, the extra one being Calibration Day.
- A year is a leap year when it is divisible by 3 and not divisible by 30. This gives a mean year of exactly 333.3 cycles.
- Year Zero is not a leap year. The rule applies unchanged to negative years.

```
year_start(y) = 333*y + floor((y-1)/3) - floor((y-1)/30)
```

This is the number of cycles from the epoch to dawn on Yearsdawn Day of year `y`. To find the year for a cycle number, start from `floor(cycle_number / 333)` and step until `year_start(y) <= cycle_number < year_start(y+1)`, or use a direct estimate.

### 2.2 Layout of the year

Day-of-year is 1-based. **[project]**

| Days (normal) | Days (leap) | Contents |
|---|---|---|
| 1-3 | 1-3 | Yearsdawn Day, 1st Sparking, 2nd Sparking |
| 4-165 | 4-165 | Months 1-6, 27 cycles each |
| 166 | 166 | 1st Periast |
| 167 | 167 | Midyear's Day |
| - | 168 | Calibration Day |
| 168 | 169 | 2nd Periast |
| 169-330 | 170-331 | Months 7-12, 27 cycles each |
| 331-333 | 332-334 | 2nd Embers, 1st Embers, Yearsend Day |

The nine regular intercalary cycles and Calibration Day belong to no month. The Embers count down: 2nd Embers comes before 1st Embers.

### 2.3 Months

| # | Name | Meaning | # | Name | Meaning |
|---|---|---|---|---|---|
| 1 | Dergálmath | Deep-winter | 7 | Mélinmot | Warmth-height |
| 2 | Tilenmot | Melting | 8 | Calencail | Greenleaf |
| 3 | Gradakhmath | Storms | 9 | Pérúnmot | Harvest |
| 4 | Calith | Greening | 10 | Yrnaes | Fading |
| 5 | Súnarast | Closest shining-one | 11 | Cailmaen | Leaf-fall |
| 6 | Telenith | Flowering | 12 | Gálrác | Cold-claw |

### 2.4 Weeks

Nine cycles, in order: Amphimis, Sulamis, Sudmis, Vertmis, Fyrmis, Andrumis, Elarmis, Islamis, Nyxis. Nyxis is the rest day.

- Every year starts on Amphimis and ends on Nyxis, making 37 weeks.
- **Calibration Day has no weekday.** The sequence resumes after it as though it were not there.
- Every date therefore has the same weekday every year. Months 1-6 begin on Vertmis and months 7-12 on Elarmis.

For day-of-year `d`: in a leap year, day 168 has no weekday, and for `d > 168` subtract 1 first. The weekday index is then `(d - 1) mod 9`.

Weeks are numbered in two ways. **[project]**

- **Week of the year**, 1 to 37: `floor((d - 1) / 9) + 1`, with `d` adjusted as above. Calibration Day has none.
- **Week of the month**, 1 to 4: the calendar row the date falls in, where a row is one week from Amphimis to Nyxis. For day `n` of the month it is `floor((n + 2) / 9) + 1` in months 1-6, and `floor((n + 5) / 9) + 1` in months 7-12. No intercalary cycle has one.

### 2.5 Seasons

| Season | English | Element | Covers |
|---|---|---|---|
| Gálráhas | Winter | Stone | Gálrác, Embers, Yearsend, Yearsdawn, Sparkings, Dergálmath |
| Léthalhas | Stirring | Air | Tilenmot, Gradakhmath |
| Cállahas | Spring | Water | Calith, Súnarast |
| Mélihas | Summer | Fire | Telenith, Periasts, Midyear's Day, Calibration Day, Mélinmot |
| Leirhas | Autumn | Wood | Calencail, Pérúnmot |
| Yrnaehas | Fading | Metal | Yrnaes, Cailmaen |

## 3. Time of day

A cycle begins at Upperside dawn, with the start of Mistful, and ends with the end of Foredawn. The date changes at dawn, not at midnight.

### 3.1 Hours and watches

| Hour | Token | Hour | Token | Watch | Token |
|---|---|---|---|---|---|
| Mistful | MST | Interlude | INT | Wineglass | WGL |
| Mornbright | MBR | Waterclock | WCK | Candleglass | CDL |
| Wakening | WKN | Courtly | CRT | Restful | RST |
| Midmorn | MMN | Studious | STD | Highnight | HNT |
| Highmorn | HMN | Nightingale | NGT | Moonheight | MHT |
| Sunheight | SHT | Twilight | TWI | Foredawn | FDN |

Each column runs downwards, then on to the next. Tokens stand in for the Eldraeic ideographs and are **[project]**.

Solar noon falls at the end of Sunheight, not within it. This is intentional: the hours were aligned to dawn when the system was formalised.

### 3.2 Rising and falling minutes

A name belongs to the *centre* of its hour or watch. Minutes count up towards the centre (rising), then back down away from it (falling).

With `e` = whole minutes elapsed in the hour or watch, and `c` = 36 for an hour or 72 for a watch:

- if `e < c`: rising, minute `e` (0 to c-1)
- otherwise: falling, minute `2c - e` (c down to 1)

**Pulses and moments always count up**, including in falling minutes. So "falling 12:00" means exactly 12 minutes remain, and "falling 12:22" is 22 pulses later.

The centre of an hour is falling 36:00, and of a watch falling 72:00. Rising 36, rising 72 and falling 0 do not exist. **[project]**

### 3.3 Underside time

Underside keeps the same dates, with day and night exchanged: the cycle opens with the six watches and closes with the twelve hours. When Upperside reads Mistful, Underside reads Wineglass.

Underside time is for display only. The compact format in section 4 always means IST. **[project]**

## 4. Text formats

### 4.1 Symbols

| | Default | Alternative |
|---|---|---|
| Rising (towards the hour) | `←` U+2190 | `+` |
| Falling (away from the hour) | `→` U+2192 | `-` |
| Moment digits ten, eleven | `A` `B` | `↊` U+218A, `↋` U+218B |

The arrow points towards or away from the name on its left. Readers may expect the reverse, so any interface should explain it.

Libraries must offer both choices as independent formatting options. Parsers must accept every form in the table, plus lower-case `a` and `b`, whatever options are set.

All numbers are base 10 in Arabic numerals except the moment, which is a single duodecimal digit after the point.

### 4.2 Long form

`{year}, {date}, {weekday}, {name}{arrow}{minute}:{pulse}.{moment}`

- `8161, Telenith 26, Sunheight→34:55.4`
- `8161, Midyear's Day, Mistful←0:00.0`
- `8161, Telenith 26, Sulamis, Sunheight→34:55.4`, with the weekday
- `8161, Telenith 26, Sunheight→34`, without pulses or moment

The date is the month name and day, or the intercalary's name. Minutes are not padded; pulses are padded to two digits. The weekday, pulses and moment are optional in display, and the weekday is left out unless asked for. The moment cannot be shown without the pulses. Omitted parts are truncated, never rounded.

The weekday follows the date. **[project]** On Calibration Day it is left out, with its comma, even when asked for.

### 4.3 Compact IST [project]

`{year}:{day-of-year}:{token}{arrow}{minute}:{pulse}.{moment}`

- `8161:164:SHT→34:55.4`
- ASCII form: `8161:164:SHT-34:55.4`

Day-of-year is padded to three digits, minutes and pulses to two. Years are unpadded, with a leading `-` when negative. This format does not sort chronologically, because falling minutes count down.

Parsers must reject out-of-range values: day 334 in a normal year, day 0, rising 36 or more in an hour (72 in a watch), falling 0, falling above 36 (72), pulses above 71, and unknown tokens.

This replaces the numeric format `3953:10:04:9-01:30.2` seen in older material, which is obsolete. Do not produce or parse it.

### 4.4 Weavetime

Weavetime is the count of whole pulses since the epoch (floored), grouped by 1,728:

`{gigapulses}.{megapulses}.{kilopulses}.{pulses}`

- `65.1022.1168.1063`

Each group after the first runs 0-1727 in base 10 and is padded to four digits. The first group is unpadded and has no upper limit. Libraries should offer an option to pad it to four digits so that text sorts chronologically for dates after the epoch. Counts before the epoch are written as `-` followed by the magnitude.

| Unit | Pulses |
|---|---|
| Kilopulse (kp) | 12^3 = 1,728 |
| Megapulse (Mp) | 12^6 |
| Gigapulse (Gp) | 12^9 |

A cycle is exactly 72 kp. The grouping is **[project]**.

### 4.5 Parsing [project]

All libraries must accept and reject the same text.

**Incomplete text.** In the long form, a missing moment, or missing pulses and moment, count as zero, so the result is the start of the pulse or minute. A weekday may be given or not; if given, it must be the right one for the date, and Calibration Day must have none. The compact form and weavetime are always complete. Weavetime gives the start of the pulse.

**Allowances.** Besides the symbols in section 4.1, parsers accept:

- accented letters in either Unicode form, composed or decomposed (normalise to NFC first);
- the apostrophe `’` U+2019 in place of `'`.

**Everything else is exact.** In particular:

- capitals, spaces, commas and padding must be as the formatter writes them, with nothing before or after;
- digits are `0` to `9` only, not the digits of other scripts;
- years, and minutes and days in the long form, have no leading zeros; no year has a `+`, and there is no year `-0`;
- the first group of a weavetime is either unpadded or padded to four digits; the others have exactly four digits and are at most 1727; zero has no `-`.

The limits in section 4.3 apply to the long form too, along with days of the month above 27, unknown names, and Calibration Day in a normal year. A value beyond the library's range must be rejected, never wrapped or clamped.

## 5. Seléne's phase

- One lunation is 13.5 cycles exactly: 1,679,616 pulses, or 20,155,392 moments. Two lunations make the 27-cycle month.
- Reference full moon: Upperside midnight on the Darkest Night of Year Zero. That is the start of Highnight on Yearsend Day, 332.75 cycles after the epoch, or 496,793,088 moments. **[project]**
- This is a mean phase. The orbit's slight eccentricity (0.01) is ignored.

```
age   = (moments_since_epoch - 496793088 + 10077696) mod 20155392    (floored)
phase = age / 20155392            0 = new, 0.5 = full
lit   = (1 - cos(2*pi*phase)) / 2
```

Phase names divide the lunation into eight equal parts, each centred on its phase: new, waxing crescent, first quarter, waxing gibbous, full, waning gibbous, last quarter, waning crescent. The index is `floor(phase * 8 + 0.5) mod 8`.

## 6. Libraries

Three libraries, in this order: **TypeScript** (for the web page), **C#/.NET** (for the Windows widget and probably the phone app) and **Python** (particularly for Linux users).

Each should provide:

1. Conversion between its platform's normal time type and an Imperial instant, both ways.
2. All fields: year, day-of-year, month, day of month, intercalary, weekday, week of the year, week of the month, season, name, rising/falling, minute, pulse, moment.
3. Construction from calendar fields, with validation.
4. Formatting and parsing for all three text formats.
5. Underside time and Seléne's phase.
6. Adding and subtracting cycles, and the difference between two instants.

**Range warning:** .NET's `DateTime` and `DateTimeOffset`, and Python's `datetime`, cannot represent dates before year 1, so they cannot hold the epoch or most of Imperial history. Each library needs its own instant type. Conversion to a platform type must fail clearly when the date is out of range. JavaScript's `Date` covers the epoch.

**Instants** count whole moments since the epoch. **[project]** Use a 64-bit or larger integer; in JavaScript a `Number` is enough, kept within its safe integers, which reach 18 million years either way. Converting from Earth time drops any fraction of a moment, so converting there and back can give an Earth time up to one moment (62.7 ms) earlier. Converting an instant to Earth time and back always gives the same instant.

Month, day of month and week of the month are empty on intercalary days. Weekday and week of the year are empty on Calibration Day. Do not invent values for them.

Every library must pass every case in `test-vectors.json`, and must survive a round trip through each format. The compact form and the complete long form round-trip to the moment, weavetime to the pulse. Add a sweep checking that consecutive cycles from year -100 to 9000 produce consecutive dates.

`test-vectors.json` contains:

| Key | What |
|---|---|
| `constants`, `year_starts`, `leap_years`, `names` | Fixed values and every name, in order |
| `instants` | Full expected output for named instants. `unix_ms` is Unix milliseconds, `moments` the instant's count |
| `valid_text` | Text that must be accepted, with the `moments` it gives |
| `invalid_compact`, `invalid_long`, `invalid_weavetime` | Text that must be rejected |
| `invalid_fields` | Calendar fields from which construction must fail |

`moon_age_moments` is `age` from section 5. `moon_lit` is `lit`, to be matched within 1e-9. Some strings differ only in Unicode form, so read the file with a JSON parser rather than copying from it.

## 7. First application: the web page

A static page using client-side JavaScript only, suitable for GitHub Pages or Azure Static Web Apps. Use relative paths so it works from a subdirectory.

**Must have**

- An ornate analogue face, following section 7.1.
- Digital readouts for IST, date and weekday, Underside time, weavetime and the reader's local time.
- Seléne's phase.
- An explanation of the arrows, by tooltip or legend.
- Links to the libraries.
- A legible layout on phones, text alternatives for the face, and respect for the reduced-motion setting.

Update from the system clock on each repaint rather than by counting ticks, so the display cannot drift.

### 7.1 The face

From the established description of a standard inland Eliéran clock:

- A fixed central dial with 12 major and 96 minor divisions.
- Around it, two moving rings read against a fixed indicator: the cycle of the week, and the week of the month.
- The month shown by rotating the whole ring mechanism, or by a third ring.
- Fancier clocks add a moon-phase ring. Hour names would be ideographs, and falling minutes are marked with a sign.

Notes for the designer:

- The main hand goes round twice per cycle, once for the day and once for the night. Each major division is one hour by day and half a watch by night, so a minor division is 9 minutes in both. The face must show clearly which half is current.
- Months do not start on Amphimis, so each spans four calendar rows (the week of the month, section 2.4). For months 1-6 the rows are 1-6, 7-15, 16-24 and 25-27. For months 7-12 they are 1-3, 4-12, 13-21 and 22-27.
- The rings need a position for the intercalary cycles, and one for Calibration Day, which has no weekday either.
- No ideographs or Eldraeic numerals exist yet. Use names or tokens, and keep them replaceable.

### 7.2 A weavetime face [project]

A second kind of face shows weavetime (section 4.4) and puts IST among the readouts. It need not be analogue, and does not show day or night, rising or falling, or the calendar.

- It gives all four groups in figures, in base 10, and these are always exact.
- Whatever else it draws may count in twelves, since a group is 12 x 12 x 12. It may run a few pulses behind the figures for the sake of the picture, but must then catch up.
- It may quietly mark every 72 kilopulses, which is one cycle. In every megapulse the first such mark is at its start, and each falls exactly at dawn.

## 8. Out of scope for now

- Holidays. The list is incomplete and will come in a later revision.
- Eldraeic scripts, ideographs and base-12 display, beyond the moment digit.
- Other worlds' local calendars, relativistic frame correction and tides.
- The desktop widget and phone app, which follow the web page.
