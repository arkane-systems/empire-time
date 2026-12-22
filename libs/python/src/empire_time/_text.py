"""Reading the three text forms."""

import re
import unicodedata
from typing import Final, NoReturn

from ._calendar import ImperialDate
from ._clock import ImperialTime
from ._constants import MOMENTS_PER_PULSE
from ._names import MONTHS, HourOrWatch, Intercalary

PULSES_PER_GROUP: Final = 1728

# In these, [0-9] and not \d, which takes digits of every script. They are used with fullmatch, not $, which allows a
# line end after it.
_LONG: Final = re.compile(
    r"(?P<year>0|-?[1-9][0-9]*), "
    r"(?P<date>[^,]+?)(?: (?P<day>0|[1-9][0-9]*))?, "
    r"(?:(?P<weekday>[^,]+), )?"
    r"(?P<name>[^,←→+-]+)(?P<arrow>[←→+-])(?P<minute>0|[1-9][0-9]*)"
    r"(?::(?P<pulse>[0-9]{2})(?:\.(?P<moment>[0-9ABab↊↋]))?)?"
)
_COMPACT: Final = re.compile(
    r"(?P<year>0|-?[1-9][0-9]*):(?P<day>[0-9]{3}):"
    r"(?P<token>[A-Z]{3})(?P<arrow>[←→+-])(?P<minute>[0-9]{2})"
    r":(?P<pulse>[0-9]{2})\.(?P<moment>[0-9ABab↊↋])"
)
_WEAVETIME: Final = re.compile(r"(?P<sign>-?)(?P<first>0|[1-9][0-9]*|[0-9]{4})\.([0-9]{4})\.([0-9]{4})\.([0-9]{4})")

_MONTH_NUMBERS: Final = {month.name: number for number, month in enumerate(MONTHS, start=1)}
_INTERCALARIES: Final = {intercalary.label: intercalary for intercalary in Intercalary}
_BY_NAME: Final = {hour.label: hour for hour in HourOrWatch}
_BY_TOKEN: Final = {hour.token: hour for hour in HourOrWatch}
_MOMENTS: Final = {
    digit: value for digits in ("0123456789AB", "0123456789ab", "0123456789↊↋") for value, digit in enumerate(digits)
}


def _refuse(text: str, form: str) -> NoReturn:
    message = f"{text!r} is not an instant in {form}"
    raise ValueError(message)


def parse_long(text: str) -> tuple[ImperialDate, ImperialTime]:
    """Read the long form into a date and time."""
    match = _LONG.fullmatch(unicodedata.normalize("NFC", text).replace("’", "'"))
    if match is None:
        _refuse(text, "the long form")
    year, name, day = int(match["year"]), match["date"], match["day"]
    if day is not None and name in _MONTH_NUMBERS:
        date = ImperialDate.from_month_and_day(year, _MONTH_NUMBERS[name], int(day))
    elif day is None and name in _INTERCALARIES:
        date = ImperialDate.from_intercalary(year, _INTERCALARIES[name])
    else:
        _refuse(text, "the long form")
    if match["weekday"] is not None and (date.weekday is None or match["weekday"] != date.weekday.label):
        message = f"{text!r} has the wrong weekday"
        raise ValueError(message)
    return date, _time_of(match, _BY_NAME.get(match["name"]), text, "the long form")


def parse_compact(text: str) -> tuple[ImperialDate, ImperialTime]:
    """Read the compact form into a date and time."""
    match = _COMPACT.fullmatch(text)
    if match is None:
        _refuse(text, "the compact form")
    date = ImperialDate(int(match["year"]), int(match["day"]))
    return date, _time_of(match, _BY_TOKEN.get(match["token"]), text, "the compact form")


def _time_of(match: re.Match[str], name: HourOrWatch | None, text: str, form: str) -> ImperialTime:
    if name is None:
        _refuse(text, form)
    return ImperialTime(
        name,
        rising=match["arrow"] in "←+",
        minute=int(match["minute"]),
        pulse=int(match["pulse"] or 0),
        moment=_MOMENTS[match["moment"] or "0"],
    )


def parse_weavetime(text: str) -> int:
    """Read weavetime into moments since the epoch, at the start of its pulse."""
    match = _WEAVETIME.fullmatch(text)
    if match is None:
        _refuse(text, "weavetime")
    pulses = int(match["first"])
    for group in match.groups()[2:]:
        if int(group) >= PULSES_PER_GROUP:
            _refuse(text, "weavetime")
        pulses = pulses * PULSES_PER_GROUP + int(group)
    if match["sign"]:
        if pulses == 0:
            _refuse(text, "weavetime")
        pulses = -pulses
    return pulses * MOMENTS_PER_PULSE
