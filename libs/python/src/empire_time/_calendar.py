"""The Harmonious Calendar: years and dates."""

from dataclasses import dataclass, field
from typing import Final, Self

from ._constants import MOMENTS_PER_CYCLE
from ._names import MONTHS, Intercalary, Season, Weekday

MAX_MOMENTS: Final = 2**53 - 1
"""The furthest that JavaScript counts exactly, so that every library covers the same instants."""

_DAYS_PER_MONTH: Final = 27
_DAYS_PER_WEEK: Final = 9
_WEEKDAYS: Final = tuple(Weekday)

# A year in order: a number is a month, of 27 days, and an intercalary is one.
_YEAR_PLAN: Final[tuple[int | Intercalary, ...]] = (
    Intercalary.YEARSDAWN_DAY,
    Intercalary.FIRST_SPARKING,
    Intercalary.SECOND_SPARKING,
    *range(1, 7),
    Intercalary.FIRST_PERIAST,
    Intercalary.MIDYEARS_DAY,
    Intercalary.CALIBRATION_DAY,
    Intercalary.SECOND_PERIAST,
    *range(7, 13),
    Intercalary.SECOND_EMBERS,
    Intercalary.FIRST_EMBERS,
    Intercalary.YEARSEND_DAY,
)

_MONTH_SEASONS: Final = {
    12: Season.WINTER,
    1: Season.WINTER,
    2: Season.STIRRING,
    3: Season.STIRRING,
    4: Season.SPRING,
    5: Season.SPRING,
    6: Season.SUMMER,
    7: Season.SUMMER,
    8: Season.AUTUMN,
    9: Season.AUTUMN,
    10: Season.FADING,
    11: Season.FADING,
}

_SUMMER_INTERCALARIES: Final = {
    Intercalary.FIRST_PERIAST,
    Intercalary.MIDYEARS_DAY,
    Intercalary.CALIBRATION_DAY,
    Intercalary.SECOND_PERIAST,
}


def is_leap_year(year: int) -> bool:
    """Whether a year has a Calibration Day: when it is divisible by 3 but not by 30."""
    return year % 3 == 0 and year % 30 != 0


def days_in_year(year: int) -> int:
    """Cycles in a year: 333, or 334 in a leap year."""
    return 334 if is_leap_year(year) else 333


def year_start(year: int) -> int:
    """Cycles from the epoch to dawn on Yearsdawn Day of a year."""
    return 333 * year + (year - 1) // 3 - (year - 1) // 30


@dataclass(frozen=True, slots=True)
class _Day:
    """What a day of the year is, the same in every year of its kind."""

    month: int | None
    day_of_month: int | None
    intercalary: Intercalary | None
    weekday: Weekday | None
    week_of_year: int | None
    week_of_month: int | None
    season: Season


def _lay_out_year(*, leap: bool) -> tuple[_Day, ...]:
    days: list[_Day] = []
    # Days so far that have a weekday. Calibration Day has none, and the week goes on after it as if it were not there.
    weekdays = 0
    for part in _YEAR_PLAN:
        if part is Intercalary.CALIBRATION_DAY:
            if leap:
                days.append(_Day(None, None, part, None, None, None, Season.SUMMER))
            continue
        first_weekday = weekdays % _DAYS_PER_WEEK
        for day in range(1 if isinstance(part, Intercalary) else _DAYS_PER_MONTH):
            weekday = _WEEKDAYS[weekdays % _DAYS_PER_WEEK]
            week_of_year = weekdays // _DAYS_PER_WEEK + 1
            if isinstance(part, Intercalary):
                season = Season.SUMMER if part in _SUMMER_INTERCALARIES else Season.WINTER
                days.append(_Day(None, None, part, weekday, week_of_year, None, season))
            else:
                week_of_month = (first_weekday + day) // _DAYS_PER_WEEK + 1
                season = _MONTH_SEASONS[part]
                days.append(_Day(part, day + 1, None, weekday, week_of_year, week_of_month, season))
            weekdays += 1
    return tuple(days)


_NORMAL_YEAR: Final = _lay_out_year(leap=False)
_LEAP_YEAR: Final = _lay_out_year(leap=True)


def _year_of_cycle(cycle: int) -> int:
    # The mean year is 333.3 cycles exactly, so this estimate is never more than a year out.
    year = cycle * 10 // 3333
    while year_start(year) > cycle:
        year -= 1
    while year_start(year + 1) <= cycle:
        year += 1
    return year


_MIN_YEAR: Final = _year_of_cycle(-MAX_MOMENTS // MOMENTS_PER_CYCLE)
_MAX_YEAR: Final = _year_of_cycle(MAX_MOMENTS // MOMENTS_PER_CYCLE)


def check_range(value: int, low: int, high: int, what: str) -> None:
    """Raise a ValueError unless a value is a whole number within a range, both ends included."""
    if not isinstance(value, int) or not low <= value <= high:
        message = f"{what} must be a whole number from {low} to {high}, not {value!r}"
        raise ValueError(message)


@dataclass(frozen=True, slots=True)
class ImperialDate:
    """A date in the Harmonious Calendar, checked when it is made.

    Fields that a date does not have are None: an intercalary cycle has no month, and Calibration Day has no
    weekday either.
    """

    year: int
    """The year. Year Zero exists, and earlier years are negative."""
    day_of_year: int
    """Day of the year, from 1."""
    month: int | None = field(init=False, compare=False)
    """The month, 1 to 12, or None on an intercalary cycle."""
    day_of_month: int | None = field(init=False, compare=False)
    """Day of the month, 1 to 27, or None on an intercalary cycle."""
    intercalary: Intercalary | None = field(init=False, compare=False)
    """The intercalary cycle, or None within a month."""
    weekday: Weekday | None = field(init=False, compare=False)
    """The day of the week, or None on Calibration Day."""
    week_of_year: int | None = field(init=False, compare=False)
    """Week of the year, 1 to 37, or None on Calibration Day."""
    week_of_month: int | None = field(init=False, compare=False)
    """The calendar row within the month, 1 to 4, or None on an intercalary cycle."""
    season: Season = field(init=False, compare=False)
    """The season."""

    def __post_init__(self) -> None:
        check_range(self.year, _MIN_YEAR, _MAX_YEAR, "The year")
        check_range(self.day_of_year, 1, days_in_year(self.year), f"The day of year {self.year}")
        day = _year_layout(self.year)[self.day_of_year - 1]
        for name in _Day.__slots__:
            object.__setattr__(self, name, getattr(day, name))

    @classmethod
    def from_day_of_year(cls, year: int, day_of_year: int) -> Self:
        """Make the date on a day of a year, counted from 1. Raises ValueError if there is none."""
        return cls(year, day_of_year)

    @classmethod
    def from_month_and_day(cls, year: int, month: int, day_of_month: int) -> Self:
        """Make the date on a day of a month. Raises ValueError if there is none."""
        check_range(year, _MIN_YEAR, _MAX_YEAR, "The year")
        check_range(month, 1, len(MONTHS), "The month")
        check_range(day_of_month, 1, _DAYS_PER_MONTH, "The day of the month")
        first = next(index for index, day in enumerate(_year_layout(year)) if day.month == month)
        return cls(year, first + day_of_month)

    @classmethod
    def from_intercalary(cls, year: int, intercalary: Intercalary) -> Self:
        """Make the date of an intercalary cycle. Raises ValueError if the year has none such."""
        check_range(year, _MIN_YEAR, _MAX_YEAR, "The year")
        for index, day in enumerate(_year_layout(year)):
            if day.intercalary is intercalary and day.intercalary is not None:
                return cls(year, index + 1)
        message = f"Year {year} has no {intercalary!r}"
        raise ValueError(message)

    def __str__(self) -> str:
        if self.month is None:
            return f"{self.year}, {self.intercalary.label if self.intercalary else ''}"
        return f"{self.year}, {MONTHS[self.month - 1].name} {self.day_of_month}"


def _year_layout(year: int) -> tuple[_Day, ...]:
    return _LEAP_YEAR if is_leap_year(year) else _NORMAL_YEAR


def date_of_cycle(cycle: int) -> ImperialDate:
    """Give the date of a cycle, counted from the epoch."""
    year = _year_of_cycle(cycle)
    return ImperialDate(year, cycle - year_start(year) + 1)


def cycle_of_date(date: ImperialDate) -> int:
    """Count the cycles from the epoch to dawn on a date."""
    return year_start(date.year) + date.day_of_year - 1
