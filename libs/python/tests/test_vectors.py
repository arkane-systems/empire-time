from typing import Any

import pytest
from vectors import INSTANTS, VECTORS, label_of

import empire_time
from empire_time import (
    HOURS,
    MONTHS,
    WATCHES,
    HourOrWatch,
    ImperialDate,
    ImperialInstant,
    ImperialTime,
    Intercalary,
    MoonPhaseName,
    Season,
    Weekday,
    days_in_year,
    is_leap_year,
    year_start,
)

BY_LABEL = {intercalary.label: intercalary for intercalary in Intercalary}
HOUR_BY_LABEL = {hour.label: hour for hour in HourOrWatch}


def test_constants() -> None:
    constants = VECTORS["constants"]
    assert constants["epoch_unix_ms"] == empire_time.EPOCH_UNIX_MILLISECONDS
    assert constants["cycle_ms"] == empire_time.MILLISECONDS_PER_CYCLE
    assert constants["moments_per_cycle"] == empire_time.MOMENTS_PER_CYCLE
    assert constants["full_moon_reference_moments"] == empire_time.FULL_MOON_REFERENCE_MOMENTS
    assert constants["lunation_moments"] == empire_time.MOMENTS_PER_LUNATION


def test_names() -> None:
    names = VECTORS["names"]
    assert [month.name for month in MONTHS] == names["months"]
    assert [month.meaning for month in MONTHS] == names["month_meanings"]
    assert [weekday.label for weekday in Weekday] == names["weekdays"]
    assert [intercalary.label for intercalary in Intercalary] == names["intercalaries"]
    assert [{"name": hour.label, "token": hour.token} for hour in HOURS] == names["hours"]
    assert [{"name": watch.label, "token": watch.token} for watch in WATCHES] == names["watches"]
    assert [{"name": season.label, "english": season.english, "element": season.element} for season in Season] == names[
        "seasons"
    ]
    assert [phase.label for phase in MoonPhaseName] == names["moon_phases"]


def test_members_are_named_after_their_labels() -> None:
    assert [weekday.name for weekday in Weekday] == [weekday.label.upper() for weekday in Weekday]
    assert [hour.name for hour in HourOrWatch] == [hour.label.upper() for hour in HourOrWatch]
    assert [season.name for season in Season] == [season.english.upper() for season in Season]
    assert [phase.name for phase in MoonPhaseName] == [phase.label.upper().replace(" ", "_") for phase in MoonPhaseName]


def test_years() -> None:
    assert VECTORS["year_starts"]
    assert VECTORS["leap_years"]
    for year, start in VECTORS["year_starts"].items():
        assert year_start(int(year)) == start, year
    for year, leap in VECTORS["leap_years"].items():
        assert is_leap_year(int(year)) == leap, year
        assert days_in_year(int(year)) == (334 if leap else 333), year


@pytest.mark.parametrize("vector", INSTANTS, ids=label_of)
def test_instant(vector: Any) -> None:
    expected = vector["expected"]
    instant = ImperialInstant.from_unix_milliseconds(vector["unix_ms"])
    date, time, moon = instant.date, instant.time, instant.to_moon_phase()
    actual = {
        "moments": instant.moments,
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
        "long": str(instant),
        "long_weekday": instant.to_long_string(weekday=True),
        "compact": instant.to_compact_string(),
        "compact_ascii": instant.to_compact_string(arrows="ascii"),
        "weavetime": instant.to_weavetime_string(),
        "weavetime_padded": instant.to_weavetime_string(padded=True),
        "underside_time": str(instant.to_underside_time()),
        "moon_age_moments": moon.age_moments,
        "moon_phase": moon.name.label,
        "moon_lit": pytest.approx(moon.lit, abs=1e-9, rel=0),
    }
    assert actual == expected

    # Back to Earth time: the first millisecond inside the same moment.
    back = instant.to_unix_milliseconds()
    assert 0 <= vector["unix_ms"] - back < 63
    assert ImperialInstant.from_unix_milliseconds(back) == instant
    assert ImperialInstant.from_unix_milliseconds(back - 1) != instant

    # Back from fields, and from every text form.
    by_name = (
        ImperialDate.from_month_and_day(date.year, expected["month"], expected["day_of_month"])
        if expected["intercalary"] is None
        else ImperialDate.from_intercalary(date.year, BY_LABEL[expected["intercalary"]])
    )
    assert by_name == date == ImperialDate.from_day_of_year(date.year, date.day_of_year)
    assert ImperialInstant.from_date(by_name, time) == instant
    assert ImperialInstant.parse_long(expected["long"]) == instant
    assert ImperialInstant.parse_long(expected["long_weekday"]) == instant
    assert ImperialInstant.parse_compact(expected["compact"]) == instant
    assert ImperialInstant.parse_compact(expected["compact_ascii"]) == instant
    pulse = instant.add_moments(-time.moment)
    assert ImperialInstant.parse_weavetime(expected["weavetime"]) == pulse
    assert ImperialInstant.parse_weavetime(expected["weavetime_padded"]) == pulse


@pytest.mark.parametrize("vector", VECTORS["valid_text"], ids=label_of)
def test_valid_text(vector: Any) -> None:
    parse = getattr(ImperialInstant, f"parse_{vector['format']}")
    assert parse(vector["text"]).moments == vector["moments"]


@pytest.mark.parametrize("form", ["long", "compact", "weavetime"])
def test_invalid_text(form: str) -> None:
    parse = getattr(ImperialInstant, f"parse_{form}")
    assert VECTORS[f"invalid_{form}"]
    for text in VECTORS[f"invalid_{form}"]:
        with pytest.raises(ValueError, match=r"."):
            print(f"accepted {text!a} as {parse(text)!r}")  # noqa: T201 - shown only on failure


@pytest.mark.parametrize("vector", VECTORS["invalid_fields"], ids=label_of)
def test_invalid_fields(vector: Any) -> None:
    fields = vector["fields"]

    def build() -> ImperialInstant:
        if "day_of_year" in fields:
            date = ImperialDate.from_day_of_year(fields["year"], fields["day_of_year"])
        elif "month" in fields:
            date = ImperialDate.from_month_and_day(fields["year"], fields["month"], fields["day_of_month"])
        else:
            date = ImperialDate.from_intercalary(fields["year"], BY_LABEL[fields["intercalary"]])
        time = ImperialTime(
            HOUR_BY_LABEL[fields["name"]], fields["rising"], fields["minute"], fields["pulse"], fields["moment"]
        )
        return ImperialInstant.from_date(date, time)

    with pytest.raises(ValueError, match=r"."):
        build()
