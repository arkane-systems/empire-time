"""Sweeps over everything, in parts that run side by side."""

import itertools
import unicodedata
from typing import Final, Literal

import pytest

from empire_time import MOMENTS_PER_CYCLE, ImperialDate, ImperialInstant, Intercalary, Weekday, year_start

PARTS: Final = 16
FIRST_YEAR, LAST_YEAR = -100, 9000


@pytest.mark.parametrize("part", range(PARTS))
def test_every_moment_of_a_cycle_survives(part: int) -> None:
    date = ImperialDate(8161, 164)
    dawn = ImperialInstant.from_date(date)
    size = MOMENTS_PER_CYCLE // PARTS
    for moments in range(part * size, (part + 1) * size):
        instant = dawn.add_moments(moments)
        milliseconds = instant.to_unix_milliseconds()
        if not (
            ImperialInstant.from_unix_milliseconds(milliseconds) == instant
            and ImperialInstant.from_unix_milliseconds(milliseconds - 1) != instant
            and ImperialInstant.from_datetime(instant.to_datetime()) == instant
            and ImperialInstant.from_date(date, instant.time) == instant
        ):
            pytest.fail(f"Moment {moments} does not survive")


Day = tuple[Intercalary | None, int | None, int | None]


def layout(*, leap: bool) -> list[Day]:
    """Write out the days of a year from the specification's table."""

    def months(first: int) -> list[Day]:
        return [(None, month, day) for month in range(first, first + 6) for day in range(1, 28)]

    names = list(Intercalary)
    middle = names[3:7] if leap else [names[3], names[4], names[6]]
    return [
        *((name, None, None) for name in names[:3]),
        *months(1),
        *((name, None, None) for name in middle),
        *months(7),
        *((name, None, None) for name in names[7:]),
    ]


@pytest.mark.parametrize("part", range(PARTS))
def test_consecutive_cycles_have_consecutive_dates(part: int) -> None:
    years = range(FIRST_YEAR, LAST_YEAR + 1)
    size = len(years) // PARTS + 1
    mine = years[part * size : (part + 1) * size]
    normal, leap = layout(leap=False), layout(leap=True)
    assert (len(normal), len(leap)) == (333, 334)

    instant = ImperialInstant.from_date(ImperialDate(mine[0], 1))
    for year in mine:
        weekdays = itertools.cycle(Weekday)
        for index, expected in enumerate(leap if year % 3 == 0 and year % 30 != 0 else normal):
            weekday = None if expected[0] is Intercalary.CALIBRATION_DAY else next(weekdays)
            date = instant.date
            if not (
                (date.year, date.day_of_year, date.weekday) == (year, index + 1, weekday)
                and (date.intercalary, date.month, date.day_of_month) == expected
                and ImperialInstant.from_date(date) == instant
            ):
                pytest.fail(f"Expected {year}, {expected}, {weekday}; got {date!r}")
            instant = instant.add_cycles(1)
    assert instant.cycle == year_start(mine[-1] + 1)


@pytest.mark.parametrize("part", range(PARTS))
def test_a_wide_sample_survives_every_form(part: int) -> None:
    first = ImperialInstant.from_date(ImperialDate(FIRST_YEAR, 1)).moments
    last = ImperialInstant.from_date(ImperialDate(LAST_YEAR + 1, 1)).moments
    arrow_choices: tuple[Literal["unicode", "ascii"], ...] = ("unicode", "ascii")
    digit_choices: tuple[Literal["letters", "turned"], ...] = ("letters", "turned")
    # A prime step, so that the sample falls on every kind of day and time.
    for moments in range(first, last, 104_729_011)[part::PARTS]:
        instant = ImperialInstant(moments)
        for arrows, digits in itertools.product(arrow_choices, digit_choices):
            for weekday in (False, True):
                text = instant.to_long_string(arrows=arrows, moment_digits=digits, weekday=weekday)
                assert ImperialInstant.parse_long(text) == instant
                assert ImperialInstant.parse_long(unicodedata.normalize("NFD", text)) == instant
            compact = instant.to_compact_string(arrows=arrows, moment_digits=digits)
            assert ImperialInstant.parse_compact(compact) == instant
