"""Seléne's phase."""

import math
from dataclasses import dataclass
from typing import Final

from ._constants import FULL_MOON_REFERENCE_MOMENTS, MOMENTS_PER_LUNATION
from ._names import MoonPhaseName

_PHASES: Final = tuple(MoonPhaseName)


@dataclass(frozen=True, slots=True)
class MoonPhase:
    """Seléne's phase. This is a mean phase: the slight eccentricity of the orbit is ignored."""

    age_moments: int
    """Moments since the new moon."""

    @property
    def phase(self) -> float:
        """How far through the lunation, from 0 at the new moon, through 0.5 at the full, to just under 1."""
        return self.age_moments / MOMENTS_PER_LUNATION

    @property
    def lit(self) -> float:
        """The fraction of the disc that is lit, from 0 to 1."""
        return (1 - math.cos(2 * math.pi * self.phase)) / 2

    @property
    def name(self) -> MoonPhaseName:
        """The name of the phase. Each takes an equal part of the lunation, centred on its phase."""
        each = MOMENTS_PER_LUNATION // len(_PHASES)
        return _PHASES[(self.age_moments + each // 2) // each % len(_PHASES)]


def moon_phase_of(moments: int) -> MoonPhase:
    """Give Seléne's phase, from moments since the epoch."""
    since_new_moon = moments - FULL_MOON_REFERENCE_MOMENTS + MOMENTS_PER_LUNATION // 2
    return MoonPhase(since_new_moon % MOMENTS_PER_LUNATION)
