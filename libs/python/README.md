# empire-time

Time and dates as they are kept in the Empire of the Star, from the
Associated Worlds setting. For Python 3.11 and later, with no dependencies.

```
pip install empire-time
```

```python
from empire_time import ImperialDate, ImperialInstant, Intercalary

now = ImperialInstant.now()
print(now)  # like 8161, Telenith 26, Sunheight→34:55.4
print(now.date.season.english)  # like Summer

midyear = ImperialInstant.from_date(ImperialDate.from_intercalary(8161, Intercalary.MIDYEARS_DAY))
midyear.to_datetime()  # 2026-12-25 15:04:33+00:00
midyear.add_cycles(1).date.intercalary  # Intercalary.SECOND_PERIAST
```

There are three text forms. Each can be read back.

```python
instant = ImperialInstant.parse_long("8161, Telenith 26, Sunheight→34:55.4")

instant.to_long_string(weekday=True, precision="minute")  # 8161, Telenith 26, Sulamis, Sunheight→34
instant.to_compact_string(arrows="ascii")  # 8161:164:SHT-34:55.4
instant.to_weavetime_string()  # 65.1022.1168.1063

str(instant.to_underside_time())  # Restful→34:55.4
instant.to_moon_phase().name  # MoonPhaseName.NEW
```

- The arrow points **towards** the name on its left (`←`, or `+`) while minutes
  rise, and **away** from it (`→`, or `-`) while they fall. Rising minutes
  count up and falling minutes count down. Pulses and moments always count up.
- An instant counts whole moments, about 62.7 ms each, since the Harmonious
  Epoch. Going from a `datetime` to an instant and back can give a time up to a
  moment earlier.
- A `datetime` must be aware. One without a time zone raises `ValueError`.
- `datetime` holds only the years 1 to 9999. For an instant outside them, which
  includes the epoch, `to_datetime` raises `OverflowError`;
  `to_unix_milliseconds` always works.

How it all works is in the
[specification](https://github.com/arkane-systems/empire-time/blob/master/spec/empire-time-spec.md).

## Licence

The code is under the MIT licence. The setting, with its calendar and names, is
© Alistair Young; showing Imperial time with this library needs no further
permission.
