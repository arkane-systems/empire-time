"""Every name in the calendar and the clock, in order."""

from enum import Enum
from typing import Final, NamedTuple


class Month(NamedTuple):
    """A month's name and what it means."""

    name: str
    meaning: str


MONTHS: Final = (
    Month("Dergálmath", "Deep-winter"),
    Month("Tilenmot", "Melting"),
    Month("Gradakhmath", "Storms"),
    Month("Calith", "Greening"),
    Month("Súnarast", "Closest shining-one"),
    Month("Telenith", "Flowering"),
    Month("Mélinmot", "Warmth-height"),
    Month("Calencail", "Greenleaf"),
    Month("Pérúnmot", "Harvest"),
    Month("Yrnaes", "Fading"),
    Month("Cailmaen", "Leaf-fall"),
    Month("Gálrác", "Cold-claw"),
)
"""The twelve months. Month 1 is the first."""


class Weekday(Enum):
    """A day of the week, in order. Nyxis is the rest day."""

    AMPHIMIS = "Amphimis"
    SULAMIS = "Sulamis"
    SUDMIS = "Sudmis"
    VERTMIS = "Vertmis"
    FYRMIS = "Fyrmis"
    ANDRUMIS = "Andrumis"
    ELARMIS = "Elarmis"
    ISLAMIS = "Islamis"
    NYXIS = "Nyxis"

    @property
    def label(self) -> str:
        """The weekday's name."""
        return self.value


class Intercalary(Enum):
    """A cycle that belongs to no month, in the order they fall. Calibration Day comes only in leap years."""

    YEARSDAWN_DAY = "Yearsdawn Day"
    FIRST_SPARKING = "1st Sparking"
    SECOND_SPARKING = "2nd Sparking"
    FIRST_PERIAST = "1st Periast"
    MIDYEARS_DAY = "Midyear's Day"
    CALIBRATION_DAY = "Calibration Day"
    SECOND_PERIAST = "2nd Periast"
    SECOND_EMBERS = "2nd Embers"
    FIRST_EMBERS = "1st Embers"
    YEARSEND_DAY = "Yearsend Day"

    @property
    def label(self) -> str:
        """The intercalary cycle's name."""
        return self.value


class Season(Enum):
    """A season, by its English name. The year begins and ends in winter."""

    WINTER = ("Gálráhas", "Winter", "Stone")
    STIRRING = ("Léthalhas", "Stirring", "Air")
    SPRING = ("Cállahas", "Spring", "Water")
    SUMMER = ("Mélihas", "Summer", "Fire")
    AUTUMN = ("Leirhas", "Autumn", "Wood")
    FADING = ("Yrnaehas", "Fading", "Metal")

    @property
    def label(self) -> str:
        """The season's name."""
        return self.value[0]

    @property
    def english(self) -> str:
        """The season's English name."""
        return self.value[1]

    @property
    def element(self) -> str:
        """The element that goes with the season."""
        return self.value[2]


class HourOrWatch(Enum):
    """An hour of the day or a watch of the night, in order from dawn."""

    MISTFUL = ("Mistful", "MST")
    MORNBRIGHT = ("Mornbright", "MBR")
    WAKENING = ("Wakening", "WKN")
    MIDMORN = ("Midmorn", "MMN")
    HIGHMORN = ("Highmorn", "HMN")
    SUNHEIGHT = ("Sunheight", "SHT")
    INTERLUDE = ("Interlude", "INT")
    WATERCLOCK = ("Waterclock", "WCK")
    COURTLY = ("Courtly", "CRT")
    STUDIOUS = ("Studious", "STD")
    NIGHTINGALE = ("Nightingale", "NGT")
    TWILIGHT = ("Twilight", "TWI")
    WINEGLASS = ("Wineglass", "WGL")
    CANDLEGLASS = ("Candleglass", "CDL")
    RESTFUL = ("Restful", "RST")
    HIGHNIGHT = ("Highnight", "HNT")
    MOONHEIGHT = ("Moonheight", "MHT")
    FOREDAWN = ("Foredawn", "FDN")

    @property
    def label(self) -> str:
        """The name of the hour or watch."""
        return self.value[0]

    @property
    def token(self) -> str:
        """The three letters that stand in for its ideograph, used in the compact form."""
        return self.value[1]


HOURS: Final = tuple(HourOrWatch)[:12]
"""The twelve hours of the day, in order from dawn."""

WATCHES: Final = tuple(HourOrWatch)[12:]
"""The six watches of the night, in order from dusk."""


class MoonPhaseName(Enum):
    """One of the eight phases of the moon, in order from the new moon."""

    NEW = "new"
    WAXING_CRESCENT = "waxing crescent"
    FIRST_QUARTER = "first quarter"
    WAXING_GIBBOUS = "waxing gibbous"
    FULL = "full"
    WANING_GIBBOUS = "waning gibbous"
    LAST_QUARTER = "last quarter"
    WANING_CRESCENT = "waning crescent"

    @property
    def label(self) -> str:
        """The name of the phase."""
        return self.value
