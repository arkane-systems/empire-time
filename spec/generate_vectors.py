#!/usr/bin/env python3
"""Non-normative reference implementation. Regenerates test-vectors.json.

Usage: python generate_vectors.py > test-vectors.json
The specification (empire-time-spec.md) is normative; if they disagree, it wins.
"""
import io, json, math, sys

EPOCH_MS = -252_815_036_127_000      # Harmonious Epoch, Unix ms
CYCLE_MS = 93_600_000
MOMENTS_PER_CYCLE = 1_492_992        # 124,416 pulses x 12
HALF = MOMENTS_PER_CYCLE // 2
FULL_MOON = 332 * MOMENTS_PER_CYCLE + 3 * MOMENTS_PER_CYCLE // 4
LUNATION = 27 * MOMENTS_PER_CYCLE // 2

MONTHS = "Dergálmath Tilenmot Gradakhmath Calith Súnarast Telenith Mélinmot Calencail Pérúnmot Yrnaes Cailmaen Gálrác".split()
WEEKDAYS = "Amphimis Sulamis Sudmis Vertmis Fyrmis Andrumis Elarmis Islamis Nyxis".split()
HOURS = "Mistful Mornbright Wakening Midmorn Highmorn Sunheight Interlude Waterclock Courtly Studious Nightingale Twilight".split()
WATCHES = "Wineglass Candleglass Restful Highnight Moonheight Foredawn".split()
TOKENS = dict(zip(HOURS + WATCHES, "MST MBR WKN MMN HMN SHT INT WCK CRT STD NGT TWI WGL CDL RST HNT MHT FDN".split()))
PHASES = ["new", "waxing crescent", "first quarter", "waxing gibbous", "full", "waning gibbous", "last quarter", "waning crescent"]
DUO = "0123456789AB"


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
    weave = "-" * (pulses < 0) + ".".join(
        [str(a // 1728**3)] + [f"{a // 1728**k % 1728:04}" for k in (2, 1, 0)])
    arrow = "←" if rising else "→"
    date = inter or f"{MONTHS[month - 1]} {dom}"
    age = (total - FULL_MOON + LUNATION // 2) % LUNATION
    return {
        "year": y, "day_of_year": day, "month": month, "day_of_month": dom,
        "intercalary": inter, "weekday": wd, "name": name, "rising": rising,
        "minute": minute, "pulse": pulse, "moment": moment,
        "long": f"{y}, {date}, {name}{arrow}{minute}:{pulse:02}.{DUO[moment]}",
        "compact": f"{y}:{day:03}:{TOKENS[name]}{arrow}{minute:02}:{pulse:02}.{DUO[moment]}",
        "compact_ascii": f"{y}:{day:03}:{TOKENS[name]}{'+' if rising else '-'}{minute:02}:{pulse:02}.{DUO[moment]}",
        "weavetime": weave,
        "underside_time": f"{un}{'←' if ur else '→'}{umin}:{up:02}.{DUO[umo]}",
        "moon_age_moments": age,
        "moon_phase": PHASES[(age * 8 + LUNATION // 2) // LUNATION % 8],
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

if __name__ == "__main__":
    out = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", newline="\n")
    doc = {
        "constants": {"epoch_unix_ms": EPOCH_MS, "cycle_ms": CYCLE_MS,
                      "moments_per_cycle": MOMENTS_PER_CYCLE,
                      "full_moon_reference_moments": FULL_MOON, "lunation_moments": LUNATION},
        "year_starts": {str(y): year_start(y) for y in (-31, -30, -29, -3, -2, -1, 0, 1, 3, 4, 30, 31, 33, 34, 3953, 4812, 7921, 8161, 8162)},
        "leap_years": {str(y): is_leap(y) for y in (-30, -3, -1, 0, 1, 3, 27, 30, 33, 60, 8160, 8161, 8163, 8190)},
        "instants": [{"label": l, "unix_ms": t, "expected": describe(t)} for l, t in CASES],
        "invalid_compact": ["8161:334:SHT→34:55.4", "8161:000:MST←00:00.0", "8161:164:SHT←36:00.0", "8161:164:SHT→00:00.0",
                            "8161:164:SHT→37:00.0", "8161:164:RST←72:00.0", "8161:164:RST→73:00.0", "8161:164:SHT→34:72.0",
                            "8161:164:SHT→34:55.C", "8161:164:XXX→34:55.4"],
    }
    json.dump(doc, out, ensure_ascii=False, indent=2)
    out.write("\n"); out.flush()
