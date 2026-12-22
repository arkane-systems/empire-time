#!/usr/bin/env python3
"""Check that the packages agree with each other and, with a tag, that they are ready to publish.

Usage: python tools/check_release.py [TAG]

Without a tag, every version number and copy of the licence must be the same. With one, such as
v1.0.0, the version must also be the tag's, and the marks that stop a package being published by
accident must be gone.
"""
import json
import pathlib
import re
import sys
import tomllib

ROOT = pathlib.Path(__file__).resolve().parent.parent


def problems(root: pathlib.Path, tag: str | None) -> list[str]:
    typescript = json.loads((root / "libs/typescript/package.json").read_text(encoding="utf-8"))
    web = json.loads((root / "apps/web/package.json").read_text(encoding="utf-8"))
    python = tomllib.loads((root / "libs/python/pyproject.toml").read_text(encoding="utf-8"))["project"]
    dotnet = re.findall(
        r"<Version>(.*?)</Version>", (root / "libs/dotnet/Directory.Build.props").read_text(encoding="utf-8")
    )
    versions = {
        "libs/typescript/package.json": typescript["version"],
        "libs/dotnet/Directory.Build.props": dotnet[0] if len(dotnet) == 1 else None,
        "libs/python/pyproject.toml": python["version"],
        "apps/web/package.json": web["version"],
        "apps/web/package.json, for the library": web["dependencies"][typescript["name"]],
    }

    found = []
    if len(set(versions.values())) != 1:
        found += ["The versions differ:"] + [f"  {version}  {place}" for place, version in versions.items()]

    licence = (root / "LICENSE").read_bytes()
    for library in ("typescript", "python"):
        if (root / "libs" / library / "LICENSE").read_bytes() != licence:
            found.append(f"libs/{library}/LICENSE is not the same as LICENSE.")

    if tag is not None:
        if re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+", tag) is None:
            found.append(f"{tag} is not a release tag, such as v1.0.0.")
        elif tag != f"v{typescript['version']}":
            found.append(f"The tag is {tag}, but the packages are at {typescript['version']}.")
        if typescript.get("private", False):
            found.append('libs/typescript/package.json still says "private".')
        if any(classifier.startswith("Private ::") for classifier in python["classifiers"]):
            found.append('libs/python/pyproject.toml still has its "Private ::" classifier.')
        for library in ("typescript", "dotnet", "python"):
            if "Not published yet" in (root / "libs" / library / "README.md").read_text(encoding="utf-8"):
                found.append(f'libs/{library}/README.md still says "Not published yet".')
    return found


def main() -> int:
    if len(sys.argv) > 2 or sys.argv[1:2] in (["-h"], ["--help"]):
        print(__doc__, file=sys.stderr)
        return 2
    found = problems(ROOT, sys.argv[1] if len(sys.argv) == 2 else None)
    for line in found:
        print(line, file=sys.stderr)
    if found:
        return 1
    print("The packages agree." if len(sys.argv) == 1 else f"The packages are ready for {sys.argv[1]}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
