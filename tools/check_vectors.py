#!/usr/bin/env python3
"""Check that spec/test-vectors.json is exactly what spec/generate_vectors.py produces.

Usage: python tools/check_vectors.py [--write]

With --write, replace the file with fresh output. Prefer that to redirecting the generator's
output in a shell, which can change the encoding or the line endings.
"""
import pathlib
import subprocess
import sys

SPEC = pathlib.Path(__file__).resolve().parent.parent / "spec"
VECTORS = SPEC / "test-vectors.json"


def main() -> int:
    if sys.argv[1:] not in ([], ["--write"]):
        print(__doc__, file=sys.stderr)
        return 2

    fresh = subprocess.run(
        [sys.executable, str(SPEC / "generate_vectors.py")], check=True, stdout=subprocess.PIPE
    ).stdout

    if sys.argv[1:] == ["--write"]:
        VECTORS.write_bytes(fresh)
        print(f"Wrote {VECTORS.name}.")
        return 0

    if fresh != VECTORS.read_bytes():
        print(f"{VECTORS.name} differs from the generator's output.", file=sys.stderr)
        return 1

    print(f"{VECTORS.name} matches the generator.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
