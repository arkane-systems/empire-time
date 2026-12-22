"""The time of day."""

from dataclasses import dataclass, field
from typing import Final, Literal

from ._calendar import check_range
from ._constants import (
    MINUTES_PER_HOUR,
    MINUTES_PER_WATCH,
    MOMENTS_PER_CYCLE,
    MOMENTS_PER_MINUTE,
    MOMENTS_PER_PULSE,
    PULSES_PER_MINUTE,
)
from ._names import HOURS, WATCHES, HourOrWatch

Arrows = Literal["unicode", "ascii"]
"""How to mark rising and falling minutes: ← and →, or + and -."""

MomentDigits = Literal["letters", "turned"]
"""How to write ten and eleven moments: A and B, or the turned digits ↊ and ↋."""

Precision = Literal["moment", "pulse", "minute"]
"""The smallest unit to write. Smaller units are cut off, never rounded."""

_ARROWS: Final = {"unicode": ("←", "→"), "ascii": ("+", "-")}
_MOMENT_DIGITS: Final = {"letters": "0123456789AB", "turned": "0123456789↊↋"}

# Each hour and watch, with its length in minutes and its start in moments since dawn.
_LENGTHS: Final = dict.fromkeys(HOURS, MINUTES_PER_HOUR) | dict.fromkeys(WATCHES, MINUTES_PER_WATCH)
_STARTS: Final[dict[HourOrWatch, int]] = {}
_next_start = 0
for _name, _length in _LENGTHS.items():
    _STARTS[_name] = _next_start
    _next_start += _length * MOMENTS_PER_MINUTE


def arrow(*, rising: bool, arrows: Arrows) -> str:
    """Give the sign for rising or falling minutes."""
    if arrows not in _ARROWS:
        message = f"arrows must be 'unicode' or 'ascii', not {arrows!r}"
        raise ValueError(message)
    return _ARROWS[arrows][0 if rising else 1]


def moment_digit(moment: int, moment_digits: MomentDigits) -> str:
    """Give the single digit for a moment."""
    if moment_digits not in _MOMENT_DIGITS:
        message = f"moment_digits must be 'letters' or 'turned', not {moment_digits!r}"
        raise ValueError(message)
    return _MOMENT_DIGITS[moment_digits][moment]


@dataclass(frozen=True, slots=True)
class ImperialTime:
    """A time of day, checked when it is made.

    Minutes rise towards the centre of an hour or watch, counting up, then fall away from it, counting down.
    Pulses and moments always count up.
    """

    name: HourOrWatch
    """The hour of the day or watch of the night."""
    rising: bool
    """Whether the minutes are rising towards the centre, or falling away from it."""
    minute: int
    """The minute: 0 to 35 rising or 36 to 1 falling in an hour, and 0 to 71 or 72 to 1 in a watch."""
    pulse: int = 0
    """The pulse, 0 to 71."""
    moment: int = 0
    """The moment, 0 to 11."""
    _since_dawn: int = field(init=False, repr=False, compare=False)

    def __post_init__(self) -> None:
        if not isinstance(self.name, HourOrWatch):
            message = f"The name must be an hour or a watch, not {self.name!r}"
            raise ValueError(message)  # noqa: TRY004 - the documented error for a time that does not exist
        length = _LENGTHS[self.name]
        centre = length // 2
        if self.rising:
            check_range(self.minute, 0, centre - 1, f"A rising minute of {self.name.label}")
        else:
            check_range(self.minute, 1, centre, f"A falling minute of {self.name.label}")
        check_range(self.pulse, 0, PULSES_PER_MINUTE - 1, "The pulse")
        check_range(self.moment, 0, MOMENTS_PER_PULSE - 1, "The moment")

        elapsed_minutes = self.minute if self.rising else length - self.minute
        since_dawn = (
            _STARTS[self.name] + elapsed_minutes * MOMENTS_PER_MINUTE + self.pulse * MOMENTS_PER_PULSE + self.moment
        )
        object.__setattr__(self, "_since_dawn", since_dawn)

    def to_long_string(
        self,
        *,
        precision: Precision = "moment",
        arrows: Arrows = "unicode",
        moment_digits: MomentDigits = "letters",
    ) -> str:
        """Write the time as the long form does, such as ``Sunheight→34:55.4``."""
        minutes = f"{self.name.label}{arrow(rising=self.rising, arrows=arrows)}{self.minute}"
        digit = moment_digit(self.moment, moment_digits)
        match precision:
            case "minute":
                return minutes
            case "pulse":
                return f"{minutes}:{self.pulse:02}"
            case "moment":
                return f"{minutes}:{self.pulse:02}.{digit}"
        message = f"precision must be 'moment', 'pulse' or 'minute', not {precision!r}"
        raise ValueError(message)

    def __str__(self) -> str:
        return self.to_long_string()


DAWN: Final = ImperialTime(HourOrWatch.MISTFUL, rising=True, minute=0)
"""Dawn, when the cycle begins and the date changes."""


def moments_since_dawn(time: ImperialTime) -> int:
    """Count the moments from dawn to a time."""
    return time._since_dawn  # noqa: SLF001 - this module's own


def time_since_dawn(moments: int) -> ImperialTime:
    """Give the time a number of moments after dawn, which must be less than a cycle."""
    dusk = MOMENTS_PER_CYCLE // 2
    if moments < dusk:
        name = HOURS[moments // (MINUTES_PER_HOUR * MOMENTS_PER_MINUTE)]
    else:
        name = WATCHES[(moments - dusk) // (MINUTES_PER_WATCH * MOMENTS_PER_MINUTE)]
    length = _LENGTHS[name]
    elapsed_minutes, within_minute = divmod(moments - _STARTS[name], MOMENTS_PER_MINUTE)
    pulse, moment = divmod(within_minute, MOMENTS_PER_PULSE)
    rising = elapsed_minutes < length // 2
    return ImperialTime(name, rising, elapsed_minutes if rising else length - elapsed_minutes, pulse, moment)
