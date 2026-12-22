"""Instants in Imperial time."""

import time as _system_time
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import ClassVar, Final, Self

from ._calendar import MAX_MOMENTS, ImperialDate, check_range, cycle_of_date, date_of_cycle
from ._clock import (
    DAWN,
    Arrows,
    ImperialTime,
    MomentDigits,
    Precision,
    arrow,
    moment_digit,
    moments_since_dawn,
    time_since_dawn,
)
from ._constants import EPOCH_UNIX_MILLISECONDS, MILLISECONDS_PER_CYCLE, MOMENTS_PER_CYCLE, MOMENTS_PER_PULSE
from ._moon import MoonPhase, moon_phase_of
from ._text import PULSES_PER_GROUP, parse_compact, parse_long, parse_weavetime

_UNIX_EPOCH: Final = datetime(1970, 1, 1, tzinfo=UTC)
_MICROSECOND: Final = timedelta(microseconds=1)

# How many of each unit there are in a millisecond.
_MILLISECOND: Final = 1
_MICROSECONDS: Final = 1_000
_NANOSECONDS: Final = 1_000_000


def _moments_from_unix(count: int, per_millisecond: int) -> int:
    """Give the moment that contains a Unix time, counted in some fraction of a millisecond."""
    elapsed = count - EPOCH_UNIX_MILLISECONDS * per_millisecond
    return elapsed * MOMENTS_PER_CYCLE // (MILLISECONDS_PER_CYCLE * per_millisecond)


def _unix_from_moments(moments: int, per_millisecond: int) -> int:
    """Give the first Unix time within a moment, counted in some fraction of a millisecond."""
    # Negating twice turns division that rounds down into division that rounds up.
    elapsed = -(-moments * MILLISECONDS_PER_CYCLE * per_millisecond // MOMENTS_PER_CYCLE)
    return elapsed + EPOCH_UNIX_MILLISECONDS * per_millisecond


@dataclass(frozen=True, slots=True, order=True)
class ImperialInstant:
    """An instant in Imperial time: a count of whole moments since the Harmonious Epoch.

    A moment is 325/5184 of a second, about 62.7 ms. Converting from Earth time drops any fraction of a moment,
    so converting there and back can give an Earth time up to a moment earlier.
    """

    MIN: ClassVar[Self]
    """The earliest instant, about 18 million years before the epoch."""
    MAX: ClassVar[Self]
    """The latest instant, about 18 million years after the epoch."""

    moments: int
    """Whole moments since the Harmonious Epoch; negative before it."""

    def __post_init__(self) -> None:
        check_range(self.moments, -MAX_MOMENTS, MAX_MOMENTS, "An instant, in moments since the epoch,")

    @classmethod
    def now(cls) -> Self:
        """Give the present instant, from the system clock."""
        return cls(_moments_from_unix(_system_time.time_ns(), _NANOSECONDS))

    @classmethod
    def from_moments(cls, moments: int) -> Self:
        """Give the instant a number of whole moments after the epoch."""
        return cls(moments)

    @classmethod
    def from_unix_milliseconds(cls, milliseconds: int) -> Self:
        """Give the instant that contains a time in whole Unix milliseconds."""
        if not isinstance(milliseconds, int):
            message = f"Unix milliseconds must be a whole number, not {milliseconds!r}"
            raise ValueError(message)  # noqa: TRY004 - as for every other number that will not do
        return cls(_moments_from_unix(milliseconds, _MILLISECOND))

    @classmethod
    def from_datetime(cls, value: datetime) -> Self:
        """Give the instant that contains a time.

        The datetime must be aware. A naive one does not say when it is, so it raises ValueError.
        """
        if value.utcoffset() is None:
            raise ValueError("A naive datetime has no time zone, so it is not a definite instant")
        return cls(_moments_from_unix((value - _UNIX_EPOCH) // _MICROSECOND, _MICROSECONDS))

    @classmethod
    def from_date(cls, date: ImperialDate, time: ImperialTime = DAWN) -> Self:
        """Give the instant with a date and time of day. Without a time, it is dawn, when the cycle begins."""
        return cls(cycle_of_date(date) * MOMENTS_PER_CYCLE + moments_since_dawn(time))

    @classmethod
    def parse_long(cls, text: str) -> Self:
        """Read the long form, such as ``8161, Telenith 26, Sunheight→34:55.4``.

        The weekday may be given after the date, and must then be right. Missing pulses or moments count as zero.
        Raises ValueError if the text is not in this form, or there is no such date or time.
        """
        return cls.from_date(*parse_long(text))

    @classmethod
    def parse_compact(cls, text: str) -> Self:
        """Read the compact form, such as ``8161:164:SHT→34:55.4``. It always means Imperial Standard Time.

        Raises ValueError if the text is not in this form, or there is no such date or time.
        """
        return cls.from_date(*parse_compact(text))

    @classmethod
    def parse_weavetime(cls, text: str) -> Self:
        """Read weavetime, such as ``65.1022.1168.1063``, giving the first moment of its pulse.

        Raises ValueError if the text is not in this form, or a group is too large.
        """
        return cls(parse_weavetime(text))

    @property
    def cycle(self) -> int:
        """Whole cycles from the epoch to the dawn that began this cycle."""
        return self.moments // MOMENTS_PER_CYCLE

    @property
    def date(self) -> ImperialDate:
        """The date."""
        return date_of_cycle(self.cycle)

    @property
    def time(self) -> ImperialTime:
        """The time of day."""
        return time_since_dawn(self.moments % MOMENTS_PER_CYCLE)

    def to_unix_milliseconds(self) -> int:
        """Give the first whole Unix millisecond within this instant. Converting it back gives the same instant."""
        return _unix_from_moments(self.moments, _MILLISECOND)

    def to_datetime(self) -> datetime:
        """Give the first microsecond within this instant, in UTC. Converting it back gives the same instant.

        Raises OverflowError outside the years 1 to 9999, which are all that datetime can hold. That leaves out
        the epoch, and most of Imperial history.
        """
        try:
            return _UNIX_EPOCH + timedelta(microseconds=_unix_from_moments(self.moments, _MICROSECONDS))
        except OverflowError:
            message = "This instant is outside the years 1 to 9999, so datetime cannot hold it"
            raise OverflowError(message) from None

    def add_cycles(self, cycles: int) -> Self:
        """Give the instant a number of whole cycles later, or earlier if negative, at the same time of day."""
        return self.add_moments(cycles * MOMENTS_PER_CYCLE)

    def add_moments(self, moments: int) -> Self:
        """Give the instant a number of whole moments later, or earlier if negative."""
        return type(self)(self.moments + moments)

    def moments_since(self, other: Self) -> int:
        """Count whole moments from another instant to this one; negative if this one is earlier."""
        return self.moments - other.moments

    def to_underside_time(self) -> ImperialTime:
        """Give the time of day on Underside, where day and night are exchanged. The date is the same.

        This is for display only. Text that is to be read back is always Imperial Standard Time.
        """
        return time_since_dawn((self.moments + MOMENTS_PER_CYCLE // 2) % MOMENTS_PER_CYCLE)

    def to_moon_phase(self) -> MoonPhase:
        """Give Seléne's phase."""
        return moon_phase_of(self.moments)

    def to_long_string(
        self,
        *,
        weekday: bool = False,
        precision: Precision = "moment",
        arrows: Arrows = "unicode",
        moment_digits: MomentDigits = "letters",
    ) -> str:
        """Write the long form, such as ``8161, Telenith 26, Sunheight→34:55.4``.

        With ``weekday``, it follows the date, except on Calibration Day, which has none.
        """
        date = self.date
        parts = [str(date)]
        if weekday and date.weekday is not None:
            parts.append(date.weekday.label)
        parts.append(self.time.to_long_string(precision=precision, arrows=arrows, moment_digits=moment_digits))
        return ", ".join(parts)

    def to_compact_string(self, *, arrows: Arrows = "unicode", moment_digits: MomentDigits = "letters") -> str:
        """Write the compact form, such as ``8161:164:SHT→34:55.4``. It does not sort in order of time."""
        date, time = self.date, self.time
        sign = arrow(rising=time.rising, arrows=arrows)
        digit = moment_digit(time.moment, moment_digits)
        return f"{date.year}:{date.day_of_year:03}:{time.name.token}{sign}{time.minute:02}:{time.pulse:02}.{digit}"

    def to_weavetime_string(self, *, padded: bool = False) -> str:
        """Write weavetime, such as ``65.1022.1168.1063``: whole pulses since the epoch, in groups of 1,728.

        With ``padded``, the first group has at least four digits, so that text sorts in order of time after the
        epoch.
        """
        pulses = self.moments // MOMENTS_PER_PULSE
        rest, ones = divmod(abs(pulses), PULSES_PER_GROUP)
        rest, kilos = divmod(rest, PULSES_PER_GROUP)
        gigas, megas = divmod(rest, PULSES_PER_GROUP)
        first = f"{gigas:04}" if padded else str(gigas)
        return f"{'-' if pulses < 0 else ''}{first}.{megas:04}.{kilos:04}.{ones:04}"

    def __str__(self) -> str:
        return self.to_long_string()


ImperialInstant.MIN = ImperialInstant(-MAX_MOMENTS)
ImperialInstant.MAX = ImperialInstant(MAX_MOMENTS)
