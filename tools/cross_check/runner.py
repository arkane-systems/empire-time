"""Answers cross_check.py's cases with the Python library."""

import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "libs" / "python" / "src"))

from empire_time import ImperialInstant

SAFE = 2**53 - 1


def describe(instant: ImperialInstant) -> dict[str, object]:
    """Give everything about an instant, named as in the test vectors."""
    date, time, moon = instant.date, instant.time, instant.to_moon_phase()
    unix_ms = instant.to_unix_milliseconds()
    return {
        "moments": instant.moments,
        # JavaScript cannot hold the rest exactly.
        "unix_ms": unix_ms if abs(unix_ms) <= SAFE - 252_815_036_127_000 else None,
        "year": date.year,
        "day_of_year": date.day_of_year,
        "month": date.month,
        "day_of_month": date.day_of_month,
        "intercalary": date.intercalary and date.intercalary.label,
        "weekday": date.weekday and date.weekday.label,
        "week_of_year": date.week_of_year,
        "week_of_month": date.week_of_month,
        "season": date.season.label,
        "name": time.name.label,
        "rising": time.rising,
        "minute": time.minute,
        "pulse": time.pulse,
        "moment": time.moment,
        "long": instant.to_long_string(weekday=True, moment_digits="turned"),
        "long_minute": instant.to_long_string(precision="minute"),
        "compact": instant.to_compact_string(),
        "compact_ascii": instant.to_compact_string(arrows="ascii"),
        "weavetime": instant.to_weavetime_string(),
        "weavetime_padded": instant.to_weavetime_string(padded=True),
        "underside_time": str(instant.to_underside_time()),
        "moon_age_moments": moon.age_moments,
        "moon_phase": moon.name.label,
        "moon_lit": moon.lit,
    }


def answer(case: dict[str, object]) -> object:
    """Answer one case."""
    if "moments" in case:
        return describe(ImperialInstant.from_moments(case["moments"]))
    if "unix_ms" in case:
        return ImperialInstant.from_unix_milliseconds(case["unix_ms"]).moments
    try:
        return getattr(ImperialInstant, f"parse_{case['form']}")(case["text"]).moments
    except ValueError:
        return None


for line in sys.stdin:
    print(json.dumps(answer(json.loads(line))))
