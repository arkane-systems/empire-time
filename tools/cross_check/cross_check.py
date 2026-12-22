#!/usr/bin/env python3
"""Give the same random instants and text to all three libraries, and compare their answers.

Usage: python tools/cross_check/cross_check.py [--seed N] [--count N]

The same seed always gives the same cases. Build the C# side first:

    dotnet build libs/dotnet/tools/ArkaneSystems.EmpireTime.CrossCheck -c Release

Each library has a small runner that reads one case to a line, as JSON, and writes one answer to a line. An answer is
null when the library refuses the case.
"""

import argparse
import json
import pathlib
import random
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CROSS_CHECK = "ArkaneSystems.EmpireTime.CrossCheck"

RUNNERS = {
    "TypeScript": ["node", str(HERE / "runner.ts")],
    "C#": ["dotnet", str(ROOT / f"libs/dotnet/tools/{CROSS_CHECK}/bin/Release/net10.0/{CROSS_CHECK}.dll")],
    "Python": [sys.executable, str(HERE / "runner.py")],
}

MAX_MOMENTS = 2**53 - 1
MOMENTS_PER_CYCLE = 1_492_992
EPOCH_MS = -252_815_036_127_000

# Characters that a parser might wrongly let through, or wrongly refuse, along with some that belong.
CHARACTERS = (
    "0123456789ABab←→+-:., '↊↋’"
    "\t\n\r\u00a0\u2003\u200b\ufeff"  # Spaces of other kinds, and things that cannot be seen
    "\u0301\u0341\u0300\u0323"  # Accents by themselves
    "áéúàÁ٣３²½−–⟵➔`´ʼCcxXKſ"  # Digits, signs, quotes and letters that look like ours
)
NAMES = json.loads((ROOT / "spec" / "test-vectors.json").read_text(encoding="utf-8"))["names"]
HOURS = NAMES["hours"] + NAMES["watches"]


def random_moments(rng: random.Random) -> int:
    """Choose an instant: anywhere at all, near the present, close to a turning point, or at an end of the range."""
    kind = rng.randrange(8)
    if kind == 0:
        return rng.randint(-MAX_MOMENTS, MAX_MOMENTS)
    if kind == 1:
        return rng.choice((-1, 1)) * (MAX_MOMENTS - rng.randrange(3))
    cycle = rng.randint(-200 * 333, 9000 * 333)
    if kind < 5:
        # Within a few moments of the start of some minute, where most of the turning points are.
        return cycle * MOMENTS_PER_CYCLE + rng.randrange(1728) * 864 + rng.randint(-2, 2)
    return cycle * MOMENTS_PER_CYCLE + rng.randrange(MOMENTS_PER_CYCLE)


def random_text(rng: random.Random, form: str) -> str:
    """Write a date and time that may or may not exist, in one of the forms, then perhaps spoil it."""
    year = str(rng.choice((8161, 8163, 0, -1, -3, 30, rng.randint(-12000, 12000), rng.randint(-(10**9), 10**9))))
    arrow = rng.choice("←→+-")
    # Mostly good values, with those at the edges more often than chance would have them.
    minute = rng.choice((0, 1, 35, 36, 37, 71, 72, 73)) if rng.random() < 0.3 else rng.randint(1, 35)
    pulse = f"{rng.choice((0, 71, 72)) if rng.random() < 0.2 else rng.randrange(72):02}"
    moment = rng.choice("0123456789ABab↊↋")
    hour = rng.choice(HOURS)
    if form == "compact":
        day = rng.choice((0, 1, 167, 168, 169, 333, 334, 335)) if rng.random() < 0.3 else rng.randint(1, 333)
        text = f"{year}:{day:03}:{hour['token']}{arrow}{minute:02}:{pulse}.{moment}"
    elif form == "long":
        date = (
            rng.choice(NAMES["intercalaries"])
            if rng.random() < 0.3
            else f"{rng.choice(NAMES['months'])} {rng.choice((0, 1, 27, 28)) if rng.random() < 0.2 else rng.randint(1, 27)}"
        )
        weekday = f", {rng.choice(NAMES['weekdays'])}" if rng.random() < 0.2 else ""
        ending = rng.choice((f":{pulse}.{moment}", f":{pulse}", ""))
        text = f"{year}, {date}{weekday}, {hour['name']}{arrow}{minute}{ending}"
    else:
        groups = [f"{rng.choice((0, 1, 1727, 1728, rng.randrange(1728), rng.randrange(1728))):04}" for _ in range(3)]
        first = rng.choice((0, 1, 65, 9999, 10000, 145661, 145662, rng.randrange(200)))
        text = f"{rng.choice(('', '', '-'))}{first:{rng.choice(('', '04'))}}.{'.'.join(groups)}"
    for _ in range(rng.choice((0, 0, 0, 1, 1, 2))):
        text = spoil(rng, text)
    return text


def spoil(rng: random.Random, text: str) -> str:
    """Change one thing about some text."""
    at = rng.randrange(len(text) + 1)
    match rng.randrange(7):
        case 0:
            return text[:at] + text[at + 1 :]
        case 1:
            return text[:at] + rng.choice(CHARACTERS) + text[at:]
        case 2:
            return text[:at] + rng.choice(CHARACTERS) + text[at + 1 :]
        case 3:
            return text[:at] + text[at : at + 2][::-1] + text[at + 2 :]
        case 4:
            return text[:at] + text[at : at + rng.randint(1, 8)] + text[at:]
        case 5:
            # Take the accents off their letters, with one or other of the acute accents.
            mark = rng.choice("\u0301\u0341")
            for composed, letter in zip("áéú", "aeu", strict=True):
                text = text.replace(composed, letter + mark)
            return text
        case _:
            return text.swapcase() if rng.random() < 0.3 else text.replace("'", "’")


def make_cases(seed: int, count: int) -> list[dict[str, object]]:
    """Make the cases: a third each of instants by count, instants by Unix time, and text."""
    rng = random.Random(seed)
    cases: list[dict[str, object]] = []
    for _ in range(count):
        cases.append({"moments": random_moments(rng)})
        cases.append({"unix_ms": rng.choice((rng.randint(-(2**52), 2**52), EPOCH_MS + rng.randint(-(10**9), 10**9)))})
        cases.extend({"form": form, "text": random_text(rng, form)} for form in ("long", "compact", "weavetime"))
    return cases


def run(name: str, lines: str, expected: int) -> list[object]:
    """Give every case to one library's runner, and collect its answers."""
    result = subprocess.run(RUNNERS[name], input=lines, capture_output=True, encoding="utf-8", check=False)
    answers = result.stdout.splitlines()
    if result.returncode != 0 or len(answers) != expected:
        sys.exit(
            f"{name} answered {len(answers)} of {expected} cases, with exit code {result.returncode}.\n{result.stderr}"
        )
    return [json.loads(answer) for answer in answers]


def same(first: object, second: object) -> bool:
    """Compare two answers. The moon's lit fraction need only be close, as the spec says."""
    if isinstance(first, dict) and isinstance(second, dict):
        first, second = dict(first), dict(second)
        if abs(first.pop("moon_lit") - second.pop("moon_lit")) > 1e-9:
            return False
    return first == second


def main() -> int:
    """Run the check."""
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--seed", type=int, default=8161)
    parser.add_argument("--count", type=int, default=10_000, help="how many of each kind of case")
    options = parser.parse_args()

    cases = make_cases(options.seed, options.count)
    lines = "".join(json.dumps(case) + "\n" for case in cases)
    with ThreadPoolExecutor() as pool:
        futures = {name: pool.submit(run, name, lines, len(cases)) for name in RUNNERS}
        answers = {name: future.result() for name, future in futures.items()}

    differences = 0
    for index, case in enumerate(cases):
        given = {name: answers[name][index] for name in RUNNERS}
        reference, *others = given.values()
        if not all(same(reference, other) for other in others):
            differences += 1
            if differences <= 10:
                print(f"{json.dumps(case)}")
                for name, answer in given.items():
                    print(f"    {name}: {json.dumps(answer)}")

    # Text that is all good, or all bad, would test very little.
    for form in ("long", "compact", "weavetime"):
        results = [answers["Python"][i] is not None for i, case in enumerate(cases) if case.get("form") == form]
        accepted = sum(results) / len(results)
        print(f"{form}: {accepted:.0%} of {len(results)} accepted")
        if not 0.1 < accepted < 0.9:
            sys.exit("That is too one-sided to be a fair test.")

    print(f"{len(cases)} cases, seed {options.seed}: {differences or 'no'} differences.")
    return 1 if differences else 0


if __name__ == "__main__":
    sys.exit(main())
