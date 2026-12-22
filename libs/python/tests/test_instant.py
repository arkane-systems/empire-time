import copy
import dataclasses
import pickle
import time as system_time
from datetime import UTC, datetime, timedelta, timezone
from functools import partial
from typing import TYPE_CHECKING, Any

import pytest

from empire_time import (
    EPOCH_UNIX_MILLISECONDS,
    FULL_MOON_REFERENCE_MOMENTS,
    MOMENTS_PER_CYCLE,
    MOMENTS_PER_LUNATION,
    MONTHS,
    HourOrWatch,
    ImperialDate,
    ImperialInstant,
    ImperialTime,
    Intercalary,
    MoonPhaseName,
)

if TYPE_CHECKING:
    from collections.abc import Callable

MIDYEAR = ImperialInstant.from_date(ImperialDate.from_intercalary(8161, Intercalary.MIDYEARS_DAY))
FALLING = ImperialInstant.parse_long("8161, Telenith 26, Sunheight→3:07.B")
RISING = ImperialInstant.parse_long("8161, Telenith 26, Restful←40:00.A")
MAX_MOMENTS = 9_007_199_254_740_991


def test_datetime_both_ways() -> None:
    utc = datetime(2026, 12, 25, 15, 4, 33, tzinfo=UTC)
    assert ImperialInstant.from_datetime(utc) == MIDYEAR
    assert ImperialInstant.from_datetime(utc.astimezone(timezone(timedelta(hours=-6)))) == MIDYEAR
    assert MIDYEAR.to_datetime() == utc
    assert MIDYEAR.to_datetime().tzinfo is UTC


def test_naive_datetime_is_refused() -> None:
    with pytest.raises(ValueError, match="naive"):
        ImperialInstant.from_datetime(datetime(2026, 12, 25))  # noqa: DTZ001


def test_microseconds_and_milliseconds_agree() -> None:
    unix_epoch = datetime(1970, 1, 1, tzinfo=UTC)
    for microseconds in range(-200_000, 200_000, 7):
        value = unix_epoch + timedelta(microseconds=microseconds)
        instant = ImperialInstant.from_datetime(value)
        back = instant.to_datetime()
        assert timedelta(0) <= value - back < timedelta(microseconds=62_693)
        assert ImperialInstant.from_datetime(back) == instant
        assert ImperialInstant.from_datetime(back - timedelta(microseconds=1)) == instant.add_moments(-1)
        assert ImperialInstant.from_unix_milliseconds(microseconds // 1000 + 1) >= instant


def test_datetime_limits() -> None:
    last = ImperialInstant.from_datetime(datetime.max.replace(tzinfo=UTC))
    first = ImperialInstant.from_datetime(datetime.min.replace(tzinfo=UTC))
    assert ImperialInstant.from_datetime(last.to_datetime()) == last
    assert first.date.year == 6112
    beyond = [last.add_moments(1), first.add_moments(-1), ImperialInstant(0), ImperialInstant.MIN, ImperialInstant.MAX]
    for instant in beyond:
        with pytest.raises(OverflowError, match="1 to 9999"):
            instant.to_datetime()


def test_now() -> None:
    before = system_time.time_ns() // 1_000_000
    now = ImperialInstant.now().to_unix_milliseconds()
    assert before - 63 < now <= system_time.time_ns() // 1_000_000


def test_ends_of_the_range() -> None:
    assert ImperialInstant.MIN.moments == -MAX_MOMENTS
    assert ImperialInstant.MAX.moments == MAX_MOMENTS
    for end in (ImperialInstant.MIN, ImperialInstant.MAX):
        assert ImperialInstant.from_date(end.date, end.time) == end
        assert ImperialInstant.from_unix_milliseconds(end.to_unix_milliseconds()) == end
        assert ImperialInstant.parse_long(str(end)) == end
        assert ImperialInstant.parse_compact(end.to_compact_string()) == end
    assert ImperialInstant.MAX.moments_since(ImperialInstant.MIN) == 2 * MAX_MOMENTS


def test_beyond_the_range() -> None:
    last = ImperialInstant.MAX.date
    attempts: list[Callable[[], object]] = [
        lambda: ImperialInstant.from_moments(MAX_MOMENTS + 1),
        lambda: ImperialInstant.from_moments(-MAX_MOMENTS - 1),
        lambda: ImperialInstant.from_unix_milliseconds(10**30),
        lambda: ImperialInstant.MAX.add_moments(1),
        lambda: ImperialInstant.MIN.add_cycles(-1),
        lambda: ImperialDate(last.year + 1, 1),
        lambda: ImperialInstant.from_date(ImperialDate(last.year, 333)),
        lambda: ImperialInstant.parse_compact(f"{last.year}:{last.day_of_year:03}:FDN→01:71.B"),
    ]
    for year in ("20000000", "-20000000", "9" * 400, "-" + "9" * 400, "9" * 5000):
        attempts += [
            partial(ImperialInstant.parse_compact, f"{year}:001:MST←00:00.0"),
            partial(ImperialInstant.parse_long, f"{year}, Yearsdawn Day, Mistful←0"),
            partial(ImperialInstant.parse_weavetime, f"{year}.0000.0000.0000"),
        ]
    for attempt in attempts:
        with pytest.raises(ValueError, match=r"."):
            attempt()


@pytest.mark.parametrize("value", [0.0, 1.5, "0", None])
def test_only_whole_numbers(value: Any) -> None:
    for attempt in (
        lambda: ImperialInstant.from_moments(value),
        lambda: ImperialInstant.from_unix_milliseconds(value),
        lambda: ImperialDate(8161, value),
        lambda: ImperialDate(value, 1),
        lambda: ImperialTime(HourOrWatch.MISTFUL, rising=True, minute=value),
    ):
        with pytest.raises(ValueError, match="whole number"):
            attempt()


def test_arithmetic_and_order() -> None:
    time = ImperialTime(HourOrWatch.RESTFUL, rising=False, minute=72, pulse=5, moment=11)
    instant = ImperialInstant.from_date(ImperialDate.from_intercalary(8163, Intercalary.MIDYEARS_DAY), time)
    assert instant.add_cycles(1).date.intercalary is Intercalary.CALIBRATION_DAY
    assert instant.add_cycles(1).time == time
    assert instant.add_cycles(-400).add_cycles(400) == instant
    assert instant.moments_since(instant.add_cycles(1).add_moments(7)) == -MOMENTS_PER_CYCLE - 7
    earlier = MIDYEAR.add_moments(-1)
    assert sorted([MIDYEAR, earlier]) == [earlier, MIDYEAR]
    assert [ImperialInstant(n).cycle for n in (-1, -MOMENTS_PER_CYCLE, -MOMENTS_PER_CYCLE - 1)] == [-1, -1, -2]


def test_values_behave_as_values() -> None:
    for value in (MIDYEAR, MIDYEAR.date, FALLING.time, MIDYEAR.to_moon_phase()):
        assert copy.deepcopy(value) == value
        assert pickle.loads(pickle.dumps(value)) == value  # noqa: S301
        assert hash(copy.deepcopy(value)) == hash(value)
        first_field = dataclasses.fields(value)[0].name
        with pytest.raises(dataclasses.FrozenInstanceError):
            setattr(value, first_field, None)
    assert ImperialInstant(0).to_unix_milliseconds() == EPOCH_UNIX_MILLISECONDS


def test_symbols_are_chosen_independently() -> None:
    assert FALLING.to_compact_string(arrows="ascii") == "8161:164:SHT-03:07.B"
    assert FALLING.to_compact_string(moment_digits="turned") == "8161:164:SHT→03:07.↋"
    assert RISING.to_compact_string(arrows="ascii", moment_digits="turned") == "8161:164:RST+40:00.↊"
    assert RISING.to_long_string(arrows="ascii", moment_digits="turned") == "8161, Telenith 26, Restful+40:00.↊"


def test_smaller_units_are_cut_off() -> None:
    assert FALLING.to_long_string(precision="pulse") == "8161, Telenith 26, Sunheight→3:07"
    short = FALLING.to_long_string(precision="minute", weekday=True, arrows="ascii")
    assert short == "8161, Telenith 26, Sulamis, Sunheight-3"
    last = ImperialTime(HourOrWatch.MISTFUL, rising=True, minute=0, pulse=71, moment=11)
    assert last.to_long_string(precision="minute") == "Mistful←0"


@pytest.mark.parametrize("option", ["arrows", "moment_digits", "precision"])
def test_unknown_options_are_refused(option: str) -> None:
    options: dict[str, Any] = {option: "emoji"}
    with pytest.raises(ValueError, match=option):
        FALLING.to_long_string(**options)


def test_dates_and_times_write_themselves() -> None:
    assert str(FALLING.date) == "8161, Telenith 26"
    assert str(ImperialDate.from_intercalary(8163, Intercalary.CALIBRATION_DAY)) == "8163, Calibration Day"
    assert str(FALLING.time) == "Sunheight→3:07.B"


def test_padded_weavetime_sorts() -> None:
    instants = [ImperialInstant.parse_weavetime(f"{gigas}.0000.0000.0001") for gigas in (0, 9, 10, 99, 1000)]
    texts = [instant.to_weavetime_string(padded=True) for instant in instants]
    assert texts == sorted(texts)
    assert texts[1] == "0009.0000.0000.0001"


def test_unknown_names_are_refused() -> None:
    names: list[Any] = [None, "Mistful"]
    for name in names:
        with pytest.raises(ValueError, match="hour or a watch"):
            ImperialTime(name, rising=True, minute=0)
        with pytest.raises(ValueError, match="has no"):
            ImperialDate.from_intercalary(8161, name)
    assert len(MONTHS) == 12


def test_moon_phases_change_half_way_between_their_centres() -> None:
    eighth = MOMENTS_PER_LUNATION // 8
    new_moon = FULL_MOON_REFERENCE_MOMENTS - MOMENTS_PER_LUNATION // 2
    for index, name in enumerate(MoonPhaseName):
        start = ImperialInstant(new_moon + index * eighth - eighth // 2)
        assert start.to_moon_phase().name is name
        assert start.add_moments(eighth - 1).to_moon_phase().name is name
        assert start.add_moments(-1).to_moon_phase().name is not name
    full = ImperialInstant(FULL_MOON_REFERENCE_MOMENTS).to_moon_phase()
    assert (full.phase, full.lit) == (0.5, 1.0)


def test_underside_is_half_a_cycle_away() -> None:
    for moments in range(0, MOMENTS_PER_CYCLE, 97):
        instant = ImperialInstant(moments)
        assert instant.to_underside_time() == instant.add_moments(MOMENTS_PER_CYCLE // 2).time
