"""The fixed values of Imperial timekeeping."""

from typing import Final

MOMENTS_PER_PULSE: Final = 12
"""Moments in a pulse."""

PULSES_PER_MINUTE: Final = 72
"""Pulses in a minute."""

MINUTES_PER_HOUR: Final = 72
"""Minutes in an hour, the unit of the day."""

MINUTES_PER_WATCH: Final = 144
"""Minutes in a watch, the unit of the night."""

MOMENTS_PER_MINUTE: Final = MOMENTS_PER_PULSE * PULSES_PER_MINUTE
"""Moments in a minute."""

MOMENTS_PER_CYCLE: Final = 1_492_992
"""Moments in a cycle: one day and one night, 26 Earth hours."""

MILLISECONDS_PER_CYCLE: Final = 93_600_000
"""Milliseconds in a cycle."""

EPOCH_UNIX_MILLISECONDS: Final = -252_815_036_127_000
"""The Harmonious Epoch, dawn on Yearsdawn Day of Year Zero, in Unix milliseconds."""

MOMENTS_PER_LUNATION: Final = 27 * MOMENTS_PER_CYCLE // 2
"""Moments in a lunation of Seléne: 13.5 cycles."""

FULL_MOON_REFERENCE_MOMENTS: Final = 332 * MOMENTS_PER_CYCLE + 3 * MOMENTS_PER_CYCLE // 4
"""The reference full moon, at midnight on the Darkest Night of Year Zero, in moments since the epoch."""
