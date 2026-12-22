#!/usr/bin/env python3
"""Non-normative reference implementation. Regenerates test-vectors.json.

Usage: python tools/check_vectors.py --write
The specification (empire-time-spec.md) is normative; if they disagree, it wins.
"""
import io, json, math, sys, unicodedata

EPOCH_MS = -252_815_036_127_000      # Harmonious Epoch, Unix ms
CYCLE_MS = 93_600_000
MOMENTS_PER_CYCLE = 1_492_992        # 124,416 pulses x 12
HALF = MOMENTS_PER_CYCLE // 2
FULL_MOON = 332 * MOMENTS_PER_CYCLE + 3 * MOMENTS_PER_CYCLE // 4
LUNATION = 27 * MOMENTS_PER_CYCLE // 2

MONTHS = "Dergálmath Tilenmot Gradakhmath Calith Súnarast Telenith Mélinmot Calencail Pérúnmot Yrnaes Cailmaen Gálrác".split()
MEANINGS = ["Deep-winter", "Melting", "Storms", "Greening", "Closest shining-one", "Flowering", "Warmth-height",
            "Greenleaf", "Harvest", "Fading", "Leaf-fall", "Cold-claw"]
WEEKDAYS = "Amphimis Sulamis Sudmis Vertmis Fyrmis Andrumis Elarmis Islamis Nyxis".split()
HOURS = "Mistful Mornbright Wakening Midmorn Highmorn Sunheight Interlude Waterclock Courtly Studious Nightingale Twilight".split()
WATCHES = "Wineglass Candleglass Restful Highnight Moonheight Foredawn".split()
TOKENS = dict(zip(HOURS + WATCHES, "MST MBR WKN MMN HMN SHT INT WCK CRT STD NGT TWI WGL CDL RST HNT MHT FDN".split()))
PHASES = ["new", "waxing crescent", "first quarter", "waxing gibbous", "full", "waning gibbous", "last quarter", "waning crescent"]
DUO = "0123456789AB"
INTERCALARIES = ["Yearsdawn Day", "1st Sparking", "2nd Sparking", "1st Periast", "Midyear's Day", "Calibration Day",
                 "2nd Periast", "2nd Embers", "1st Embers", "Yearsend Day"]
SEASONS = [("Gálráhas", "Winter", "Stone"), ("Léthalhas", "Stirring", "Air"), ("Cállahas", "Spring", "Water"),
           ("Mélihas", "Summer", "Fire"), ("Leirhas", "Autumn", "Wood"), ("Yrnaehas", "Fading", "Metal")]


def is_leap(y):
    return y % 3 == 0 and y % 30 != 0


def year_start(y):
    """Cycles from the epoch to dawn on Yearsdawn Day of year y (floor division)."""
    return 333 * y + (y - 1) // 3 - (y - 1) // 30


def from_day_number(n):
    y = n // 333
    while year_start(y) > n:
        y -= 1
    while year_start(y + 1) <= n:
        y += 1
    return y, n - year_start(y) + 1


def describe_day(y, day):
    d = day - 1
    if is_leap(y):
        if d == 167:
            return None, None, "Calibration Day", None
        if d > 167:
            d -= 1
    wd = WEEKDAYS[d % 9]
    if d < 3:
        return None, None, ["Yearsdawn Day", "1st Sparking", "2nd Sparking"][d], wd
    if d < 165:
        return (d - 3) // 27 + 1, (d - 3) % 27 + 1, None, wd
    if d < 168:
        return None, None, ["1st Periast", "Midyear's Day", "2nd Periast"][d - 165], wd
    if d < 330:
        return (d - 168) // 27 + 7, (d - 168) % 27 + 1, None, wd
    return None, None, ["2nd Embers", "1st Embers", "Yearsend Day"][d - 330], wd


def weeks_and_season(y, day, month, dom, inter):
    """Week of the year, week of the month, and season name."""
    d = day - (is_leap(y) and day > 168)
    week = None if inter == "Calibration Day" else (d - 1) // 9 + 1
    row = None if month is None else (dom + (2 if month <= 6 else 5)) // 9 + 1
    if month is None:
        season = 3 if 166 <= day <= 169 else 0      # days 166-168, or 166-169 in a leap year
    else:
        season = month % 12 // 2
    return week, row, SEASONS[season][0]


def time_of(m, underside=False):
    """m = moments since the start of the cycle."""
    first_half, m = m < HALF, m % HALF
    if first_half != underside:
        names, size, centre = HOURS, HALF // 12, 36
    else:
        names, size, centre = WATCHES, HALF // 6, 72
    name, m = names[m // size], m % size
    minute, m = divmod(m, 864)
    rising = minute < centre
    return name, rising, minute if rising else 2 * centre - minute, m // 12, m % 12


def describe(ms):
    n, r = divmod(ms - EPOCH_MS, CYCLE_MS)
    m = r * 648 // 40625
    y, day = from_day_number(n)
    month, dom, inter, wd = describe_day(y, day)
    name, rising, minute, pulse, moment = time_of(m)
    un, ur, umin, up, umo = time_of(m, True)
    total = n * MOMENTS_PER_CYCLE + m
    pulses = total // 12
    a = abs(pulses)
    sign, groups = "-" * (pulses < 0), [a // 1728**3] + [a // 1728**k % 1728 for k in (2, 1, 0)]
    rest = "".join(f".{g:04}" for g in groups[1:])
    arrow = "←" if rising else "→"
    date = inter or f"{MONTHS[month - 1]} {dom}"
    clock = f"{name}{arrow}{minute}:{pulse:02}.{DUO[moment]}"
    week, row, season = weeks_and_season(y, day, month, dom, inter)
    age = (total - FULL_MOON + LUNATION // 2) % LUNATION
    return {
        "moments": total,
        "year": y, "day_of_year": day, "month": month, "day_of_month": dom,
        "intercalary": inter, "weekday": wd, "week_of_year": week, "week_of_month": row,
        "season": season, "name": name, "rising": rising,
        "minute": minute, "pulse": pulse, "moment": moment,
        "long": f"{y}, {date}, {clock}",
        "long_weekday": f"{y}, {date}, {wd}, {clock}" if wd else f"{y}, {date}, {clock}",
        "compact": f"{y}:{day:03}:{TOKENS[name]}{arrow}{minute:02}:{pulse:02}.{DUO[moment]}",
        "compact_ascii": f"{y}:{day:03}:{TOKENS[name]}{'+' if rising else '-'}{minute:02}:{pulse:02}.{DUO[moment]}",
        "weavetime": f"{sign}{groups[0]}{rest}",
        "weavetime_padded": f"{sign}{groups[0]:04}{rest}",
        "underside_time": f"{un}{'←' if ur else '→'}{umin}:{up:02}.{DUO[umo]}",
        "moon_age_moments": age,
        "moon_phase": PHASES[(age * 8 + LUNATION // 2) // LUNATION % 8],
        "moon_lit": round((1 - math.cos(2 * math.pi * age / LUNATION)) / 2, 12),
    }


def ms_of(y, day, moments=0):
    """Earliest whole millisecond inside the given moment."""
    return EPOCH_MS + (year_start(y) + day - 1) * CYCLE_MS + math.ceil(moments * 40625 / 648)


def at(name, minutes=0, pulses=0, moments=0):
    """Moments from dawn, for elapsed minutes into an hour or watch."""
    base = HOURS.index(name) * HALF // 12 if name in HOURS else HALF + WATCHES.index(name) * HALF // 6
    return base + minutes * 864 + pulses * 12 + moments


CASES = [
    ("Harmonious Epoch", EPOCH_MS),
    ("One millisecond before the epoch", EPOCH_MS - 1),
    ("Anchor: 8161 Midyear's Day, dawn", 1_798_211_073_000),
    ("When the anchor was chosen", 1_797_951_873_000),
    ("Unix epoch", 0),
    ("Unix 1 ms before epoch", -1),
    ("2000-01-01T00:00:00Z", 946_684_800_000),
    ("Reference full moon: Darkest Night of Year Zero", ms_of(0, 333, HALF + HALF // 2)),
    ("Reference new moon, half a lunation later", ms_of(0, 333, HALF + HALF // 2) + LUNATION // 2 * 40625 // 648),
    ("Last day of Year Zero (not leap)", ms_of(0, 333)),
    ("Year 1 begins", ms_of(1, 1)),
    ("Leap year 3: Midyear's Day", ms_of(3, 167)),
    ("Leap year 3: Calibration Day", ms_of(3, 168)),
    ("Leap year 3: 2nd Periast", ms_of(3, 169)),
    ("Leap year 3: Mélinmot 1", ms_of(3, 170)),
    ("Leap year 3: Yearsend Day", ms_of(3, 334)),
    ("Year 30 is not leap: 2nd Periast", ms_of(30, 168)),
    ("Year 30: Yearsend Day", ms_of(30, 333)),
    ("Year -3 is leap: Calibration Day", ms_of(-3, 168)),
    ("Year -30 is not leap: 2nd Periast", ms_of(-30, 168)),
    ("Hour, last moment of rising", ms_of(8163, 1, at("Sunheight", 35, 71, 11))),
    ("Hour, centre", ms_of(8163, 1, at("Sunheight", 36))),
    ("Hour, last moment of falling", ms_of(8163, 1, at("Sunheight", 71, 71, 11))),
    ("Day ends", ms_of(8163, 1, HALF - 1)),
    ("Night begins", ms_of(8163, 1, HALF)),
    ("Watch, last moment of rising", ms_of(8163, 1, at("Restful", 71, 71, 11))),
    ("Watch, centre", ms_of(8163, 1, at("Restful", 72))),
    ("Upperside midnight", ms_of(8163, 1, at("Highnight"))),
    ("Last moment of a cycle", ms_of(8163, 1, MOMENTS_PER_CYCLE - 1)),
    ("Moment digit ten (A)", ms_of(8163, 10, at("Courtly", 5, 6, 10))),
    ("Published: last connection", ms_of(4812, 0 + 3 + 6 * 27 + 3 + 27 + 14 + is_leap(4812), at("Courtly", 35, 14, 2))),
    ("Published: current time", ms_of(4812, 0 + 3 + 6 * 27 + 3 + 27 + 14 + is_leap(4812), at("Courtly", 60, 22, 3))),
    ("Published transcript header (old format 3953:10:04:9-01:30.2)", ms_of(3953, 253, at("Courtly", 71, 30, 2))),
]

# Between them these show every name. Years 8163 (leap) and 8161 (not) alternate.
SEGMENTS = HOURS + WATCHES
for i, month in enumerate(MONTHS):
    y, dom = 8163 - i % 2 * 2, 2 * i + 2
    day = 3 + i * 27 + dom + (i > 5) * (3 + is_leap(y))
    CASES.append((f"Names: {month}, {HOURS[i]}", ms_of(y, day, at(HOURS[i], 5 * i + 3, 6 * i + 1, i))))
for i, inter in enumerate(INTERCALARIES):
    day = [1, 2, 3, 166, 167, 168, 169, 332, 333, 334][i]
    watch = WATCHES[i % 6]
    CASES.append((f"Names: {inter}, {watch}", ms_of(8163, day, at(watch, 14 * i + 4, 7 * i + 2, 11 - i))))
for i in range(8):
    CASES.append((f"Moon: {PHASES[i]}", ms_of(8162, 40, 0) + i * LUNATION // 8 * 40625 // 648))


def moments_of(y, day, m=0):
    return (year_start(y) + day - 1) * MOMENTS_PER_CYCLE + m


def nfd(s):
    return unicodedata.normalize("NFD", s)


SUNHEIGHT = at("Sunheight", 38, 55, 4)
# (format, text, moments since the epoch, note)
VALID_TEXT = [
    ("compact", "8161:164:SHT→34:55.4", moments_of(8161, 164, SUNHEIGHT), "default symbols"),
    ("compact", "8161:164:SHT-34:55.4", moments_of(8161, 164, SUNHEIGHT), "ASCII falling"),
    ("compact", "8161:164:SHT+34:55.4", moments_of(8161, 164, at("Sunheight", 34, 55, 4)), "ASCII rising"),
    ("compact", "8163:010:CRT←05:06.A", moments_of(8163, 10, at("Courtly", 5, 6, 10)), "ten, upper case"),
    ("compact", "8163:010:CRT←05:06.a", moments_of(8163, 10, at("Courtly", 5, 6, 10)), "ten, lower case"),
    ("compact", "8163:010:CRT←05:06.↊", moments_of(8163, 10, at("Courtly", 5, 6, 10)), "ten, turned digit"),
    ("compact", "8163:010:CRT+05:06.B", moments_of(8163, 10, at("Courtly", 5, 6, 11)), "eleven, upper case"),
    ("compact", "8163:010:CRT+05:06.b", moments_of(8163, 10, at("Courtly", 5, 6, 11)), "eleven, lower case"),
    ("compact", "8163:010:CRT+05:06.↋", moments_of(8163, 10, at("Courtly", 5, 6, 11)), "eleven, turned digit"),
    ("compact", "8163:334:FDN-01:71.B", moments_of(8164, 1) - 1, "last moment of a leap year"),
    ("compact", "-1:333:FDN→01:71.B", -1, "negative year"),
    ("compact", "-3:168:MST+00:00.0", moments_of(-3, 168), "negative leap year, Calibration Day"),
    ("compact", "8161:164:SHT→36:00.0", moments_of(8161, 164, at("Sunheight", 36)), "centre of an hour"),
    ("compact", "8161:164:RST→72:00.0", moments_of(8161, 164, at("Restful", 72)), "centre of a watch"),
    ("long", "8161, Telenith 26, Sunheight→34:55.4", moments_of(8161, 164, SUNHEIGHT), "complete"),
    ("long", "8161, Telenith 26, Sunheight-34:55.4", moments_of(8161, 164, SUNHEIGHT), "ASCII falling"),
    ("long", "8161, Telenith 26, Sulamis, Sunheight→34:55.4", moments_of(8161, 164, SUNHEIGHT), "with weekday"),
    ("long", "8161, Telenith 26, Sunheight→34:55", moments_of(8161, 164, at("Sunheight", 38, 55)), "no moment"),
    ("long", "8161, Telenith 26, Sunheight→34", moments_of(8161, 164, at("Sunheight", 38)), "no pulses or moment"),
    ("long", "8161, Telenith 26, Sulamis, Sunheight←5", moments_of(8161, 164, at("Sunheight", 5)), "weekday, no pulses"),
    ("long", "8161, Midyear's Day, Mistful←0:00.0", moments_of(8161, 167), "straight apostrophe"),
    ("long", "8161, Midyear’s Day, Fyrmis, Mistful←0:00.0", moments_of(8161, 167), "curly apostrophe"),
    ("long", "8163, Calibration Day, Mistful←0:00.0", moments_of(8163, 168), "Calibration Day"),
    ("long", "8161, Dergálmath 1, Mistful←0:00.0", moments_of(8161, 4), "composed accents (NFC)"),
    ("long", nfd("8161, Dergálmath 1, Mistful←0:00.0"), moments_of(8161, 4), "decomposed accents (NFD)"),
    ("long", "8161, Derga\u0341lmath 1, Mistful←0:00.0", moments_of(8161, 4), "the other acute accent, U+0341"),
    ("long", nfd("-2, Pérúnmot 27, Foredawn→1:71.↋"), moments_of(-2, 250) - 1, "decomposed accents, negative year"),
    ("weavetime", "0.0000.0000.0000", 0, "the epoch"),
    ("weavetime", "0000.0000.0000.0000", 0, "the epoch, padded"),
    ("weavetime", "65.1022.1168.1063", 12 * (((65 * 1728 + 1022) * 1728 + 1168) * 1728 + 1063), "unpadded"),
    ("weavetime", "0065.1022.1168.1063", 12 * (((65 * 1728 + 1022) * 1728 + 1168) * 1728 + 1063), "padded"),
    ("weavetime", "-0.0000.0000.0001", -12, "before the epoch"),
    ("weavetime", "-0001.0000.0000.1727", -12 * (1728**3 + 1727), "before the epoch, padded"),
    ("weavetime", "10000.0000.0000.0000", 12 * 10000 * 1728**3, "first group beyond four digits"),
]

INVALID_COMPACT = [
    # Out of range
    "8161:334:SHT→34:55.4", "8161:000:MST←00:00.0", "8161:164:SHT←36:00.0", "8161:164:SHT→00:00.0",
    "8161:164:SHT→37:00.0", "8161:164:RST←72:00.0", "8161:164:RST→73:00.0", "8161:164:SHT→34:72.0",
    "8161:164:SHT→34:55.C", "8161:164:XXX→34:55.4", "8163:335:SHT→34:55.4", "8161:164:RST→00:00.0",
    # Not as written by the formatter
    "", "8161:164:sht→34:55.4", "8161:64:SHT→34:55.4", "8161:0164:SHT→34:55.4", "8161:164:SHT→4:55.4",
    "8161:164:SHT→34:5.4", "8161:164:SHT→34:55", "8161:164:SHT→34", "8161:164:SHT→34:55.44", "+8161:164:SHT→34:55.4",
    "08161:164:SHT→34:55.4", "-0:164:SHT→34:55.4", "-01:164:SHT→34:55.4", " 8161:164:SHT→34:55.4",
    "8161:164:SHT→34:55.4 ", "8161:164:SHT→34:55.4\n", "8161:164:SHT 34:55.4", "8161:164:Sunheight→34:55.4",
    # Digits of other scripts, in every place
    "٨١٦١:164:SHT→34:55.4", "8161:١٦٤:SHT→34:55.4", "8161:164:SHT→٣٤:55.4", "8161:164:SHT→34:٥٥.4", "8161:164:SHT→34:55.٤",
    "8161:164:SHT\u221234:55.4", "3953:10:04:9-01:30.2",
]

INVALID_LONG = [
    # Out of range, or not a date
    "8161, Telenith 28, Sunheight→34:55.4", "8161, Telenith 0, Sunheight→34:55.4",
    "8161, Calibration Day, Mistful←0:00.0", "8161, Telenith 26, Sunheight←36:00.0",
    "8161, Telenith 26, Sunheight→0:00.0", "8161, Telenith 26, Sunheight→37:00.0",
    "8161, Telenith 26, Restful←72:00.0", "8161, Telenith 26, Restful→73:00.0",
    "8161, Telenith 26, Sunheight→34:72.0", "8161, Telenith 26, Sunheight→34:55.C",
    "8161, Telenith, Sunheight→34:55.4", "8161, Midyear's Day 1, Mistful←0:00.0",
    "8161, January 26, Sunheight→34:55.4", "8161, Telenith 26, Noon→34:55.4",
    # Weekday
    "8161, Telenith 26, Nyxis, Sunheight→34:55.4", "8163, Calibration Day, Fyrmis, Mistful←0:00.0",
    "8161, Sulamis, Telenith 26, Sunheight→34:55.4", "8161, Telenith 26, Sulamis, Sulamis, Sunheight→34:55.4",
    "8161, Telenith 26, , Sunheight→34:55.4", "8163, Calibration Day, , Mistful←0:00.0",
    # Not as written by the formatter
    "", "8161, telenith 26, Sunheight→34:55.4", "8161, Dergalmath 1, Mistful←0:00.0",
    "8161, Telenith 26, Sunheight→34:5.4", "8161, Telenith 26, Sunheight→34.4", "8161, Telenith 26, Sunheight→34:",
    "8161, Telenith 26, Sunheight→34:55.", "8161, Telenith 26, Sunheight", "8161, Telenith 26",
    "8161, Telenith 26, Sunheight←05:00.0", "8161, Telenith 06, Sunheight→34:55.4",
    "8161,Telenith 26,Sunheight→34:55.4", "8161, Telenith  26, Sunheight→34:55.4",
    "8161, Telenith 26, Sunheight → 34:55.4", "08161, Telenith 26, Sunheight→34:55.4",
    "+8161, Telenith 26, Sunheight→34:55.4", "-0, Telenith 26, Sunheight→34:55.4",
    " 8161, Telenith 26, Sunheight→34:55.4", "8161, Telenith 26, Sunheight→34:55.4\n",
    "٨١٦١, Telenith 26, Sunheight→34:55.4", "8161, Telenith ٢٦, Sunheight→34:55.4", "8161, Telenith 26, Sunheight→٣٤:55.4",
    "8161, Telenith 26, Sunheight→34:٥٥.4", "8161, Telenith 26, Sunheight→34:55.٤", "8161, Telenith 26, SHT→34:55.4",
]

INVALID_WEAVETIME = [
    "65.1728.0000.0000", "65.0000.1728.0000", "65.0000.0000.1728", "-0.0000.0000.0000", "-0000.0000.0000.0000",
    "", "65.1022.1168", "65.1022.1168.1063.0000", "65.1022.1168.63", "65.1022.1168.01063", "065.1022.1168.1063",
    "00065.1022.1168.1063", "+65.1022.1168.1063", "65,1022,1168,1063", " 65.1022.1168.1063", "65.1022.1168.1063\n",
    "٦٥.1022.1168.1063", "65.١٠٢٢.1168.1063", "65.1022.1168.١٠٦٣", "--65.1022.1168.1063",
]

TIME = {"name": "Mistful", "rising": True, "minute": 0, "pulse": 0, "moment": 0}
DATE = {"year": 8161, "month": 6, "day_of_month": 26}
# Calendar fields that construction must refuse.
INVALID_FIELDS = [
    ("Day 0 of the year", {"year": 8161, "day_of_year": 0, **TIME}),
    ("Day 334 of a normal year", {"year": 8161, "day_of_year": 334, **TIME}),
    ("Day 335 of a leap year", {"year": 8163, "day_of_year": 335, **TIME}),
    ("Month 0", {**DATE, "month": 0, **TIME}),
    ("Month 13", {**DATE, "month": 13, **TIME}),
    ("Day 0 of a month", {**DATE, "day_of_month": 0, **TIME}),
    ("Day 28 of a month", {**DATE, "day_of_month": 28, **TIME}),
    ("Calibration Day in a normal year", {"year": 8161, "intercalary": "Calibration Day", **TIME}),
    ("Calibration Day in year 30", {"year": 30, "intercalary": "Calibration Day", **TIME}),
    ("Rising 36 in an hour", {**DATE, **TIME, "minute": 36}),
    ("Falling 0 in an hour", {**DATE, **TIME, "rising": False}),
    ("Falling 37 in an hour", {**DATE, **TIME, "rising": False, "minute": 37}),
    ("Rising 72 in a watch", {**DATE, **TIME, "name": "Restful", "minute": 72}),
    ("Falling 73 in a watch", {**DATE, **TIME, "name": "Restful", "rising": False, "minute": 73}),
    ("Negative minute", {**DATE, **TIME, "minute": -1}),
    ("Pulse 72", {**DATE, **TIME, "pulse": 72}),
    ("Negative pulse", {**DATE, **TIME, "pulse": -1}),
    ("Moment 12", {**DATE, **TIME, "moment": 12}),
    ("Negative moment", {**DATE, **TIME, "moment": -1}),
]


def check_coverage(expected):
    """Every name must appear in at least one instant's results."""
    for field, names in (("month", range(1, 13)), ("weekday", WEEKDAYS), ("intercalary", INTERCALARIES),
                         ("season", [s[0] for s in SEASONS]), ("name", SEGMENTS), ("moon_phase", PHASES),
                         ("moment", range(12)), ("week_of_month", range(1, 5))):
        missing = set(names) - {e[field] for e in expected}
        assert not missing, f"no instant shows {field} {missing}"

if __name__ == "__main__":
    out = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", newline="\n")
    instants = [{"label": l, "unix_ms": t, "expected": describe(t)} for l, t in CASES]
    check_coverage([i["expected"] for i in instants])
    doc = {
        "constants": {"epoch_unix_ms": EPOCH_MS, "cycle_ms": CYCLE_MS,
                      "moments_per_cycle": MOMENTS_PER_CYCLE,
                      "full_moon_reference_moments": FULL_MOON, "lunation_moments": LUNATION},
        "year_starts": {str(y): year_start(y) for y in (-31, -30, -29, -3, -2, -1, 0, 1, 3, 4, 30, 31, 33, 34, 3953, 4812, 7921, 8161, 8162)},
        "leap_years": {str(y): is_leap(y) for y in (-30, -3, -1, 0, 1, 3, 27, 30, 33, 60, 8160, 8161, 8163, 8190)},
        "names": {"months": MONTHS, "month_meanings": MEANINGS, "weekdays": WEEKDAYS, "intercalaries": INTERCALARIES,
                  "hours": [{"name": n, "token": TOKENS[n]} for n in HOURS],
                  "watches": [{"name": n, "token": TOKENS[n]} for n in WATCHES],
                  "seasons": [{"name": n, "english": e, "element": x} for n, e, x in SEASONS],
                  "moon_phases": PHASES},
        "instants": instants,
        "valid_text": [{"format": f, "text": s, "moments": m, "note": n} for f, s, m, n in VALID_TEXT],
        "invalid_compact": INVALID_COMPACT,
        "invalid_long": INVALID_LONG,
        "invalid_weavetime": INVALID_WEAVETIME,
        "invalid_fields": [{"label": l, "fields": f} for l, f in INVALID_FIELDS],
    }
    json.dump(doc, out, ensure_ascii=False, indent=2)
    out.write("\n"); out.flush()
