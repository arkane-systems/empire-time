# CLAUDE.md

Guidance for agents working in this repository.

## What this is

Libraries and applications that show time and date as they are kept in
the Empire of the Star, in Alistair's Associated Worlds setting. It is a
gift for his readers, so correctness against the canon and a pleasant
result both matter.

| Path | What |
|---|---|
| `spec/empire-time-spec.md` | **The authority.** Read the sections you need before writing code |
| `spec/test-vectors.json` | Results every library must reproduce. Generated; never edit it by hand |
| `spec/generate_vectors.py` | Generates the vectors. Not normative, and not a source to port from |
| `docs/api.md` | What each library offers, and its name in each language. Follow it, and change all three together |
| `docs/plan.md` | Phases, steps, open questions. Says what is being worked on |
| `tools/` | Checks shared by the whole repository (Python, standard library only). `tools/cross_check` gives all three libraries the same random cases |
| `libs/typescript` | The TypeScript library, an npm workspace of the root `package.json` |
| `libs/dotnet` | The C# library: its solution, house style kit and tests |
| `libs/python` | The Python library, managed with `uv` |
| `apps/web` | The web page: TypeScript and SVG, no framework and no bundler. `build.mjs` puts it together in `dist` |
| `docs/designs/clock-faces` | The four clock faces as first drawn. **Keep them all**; the page opens on the water garden |

## How the work is done

- **One branch per step** of the plan (`step/2.1-typescript-core`), one
  pull request each, merged with a merge commit once CI passes. Do not
  build ahead of the current step.
- **The canon is Alistair's.** Where the spec is silent or looks wrong,
  do not settle it in code: add a question to `docs/plan.md` and ask.
  When he decides, change the spec first, then the vectors, then the
  libraries, in one pull request.
- Rules marked **[project]** in the spec were settled for this project
  and are not published canon. Mark new ones the same way.
- **Write each library from the spec, not from another library or the
  generator.** Independent readings are how mistakes show up. If a
  library disagrees with a vector, find out which is wrong; do not adjust
  either to fit.
- The three libraries offer the same things under the same names, adapted
  only to each language's casing and customs.
- When the cross-check finds a difference, or a planted fault goes
  unnoticed, **add the case to the shared vectors**, so that every library
  is held to it.
- Keep `docs/plan.md` and the commands below current as steps finish.

## Traps in the time system

- **Floor, not truncate.** `/` and `%` round towards zero in JavaScript
  and C#. Dates before the epoch are ordinary and must work.
- **Integers only**, except the moon's lit fraction. Split off the cycle
  before multiplying (spec 1.3) or JavaScript loses precision.
- **Converting back rounds up**, to the first instant inside the moment.
- **Minutes fall, pulses do not.** In a falling minute the minute counts
  down while pulses and moments still count up. Falling runs 36 to 1 in an
  hour, 72 to 1 in a watch; there is no falling 0 and no rising 36 or 72.
- **The arrows look backwards:** `←` is rising, `→` is falling. ASCII `+`
  is rising, `-` falling.
- **The date changes at dawn**, not at midnight. A cycle is 26 Earth hours.
- **Calibration Day** (day 168 of a leap year) has no month, day of month,
  weekday or week. The other nine intercalary days have a weekday but no
  month. Return empty values; never invent any.
- **Year Zero exists**, and is not a leap year. Leap years are divisible
  by 3 but not by 30, for negative years too.
- `DateTime`, `DateTimeOffset` and Python's `datetime` cannot hold dates
  before year 1. Conversion to them must fail clearly, never clamp.
- **Regular expressions:** in Python and .NET, `\d` matches digits of any
  script and `$` allows a trailing newline. The parsers must accept
  neither (spec 4.5).
- Names carry accents (`Dergálmath`, `Pérúnmot`). Files are UTF-8, and
  Python on Windows needs `encoding="utf-8"` stated.

## Languages

- **TypeScript:** strict; no runtime dependencies; ES modules. Tests are
  `node:test`, run from source without a build, so use only syntax that
  Node can strip (no `enum` or parameter properties) and import with
  `.ts`. Biome formats and lints code, never the Markdown.
- **C#:** the house style, from the `csharp-house-style` skill. Its kit is
  installed inside `libs/dotnet`, not at the root. ReSharper Full Cleanup
  is the formatter of record; never `dotnet format whitespace`. It takes a
  minute, and CI fails if it would change anything. Overflow is checked.
- **Python:** 3.11 or later; typed, and checked with mypy's strict
  setting; no runtime dependencies; managed with `uv`. Ruff formats and
  lints. The longest tests are split into parts that run side by side.

Tests read `spec/test-vectors.json` where it is. Never copy it.

## Writing

Plain words, short sentences, British spelling in documents. In code,
identifiers use the spec's own terms (cycle, watch, moment, rising), not
Earth equivalents. Refer to Alistair by name. Dates are absolute.

## Hosting

The repository is on **Gitea** (`gitea.arkane-systems.lan`), not GitHub:
use `gt` for pull requests, runs and the API; `gh` does not apply.
Workflows live in `.gitea/workflows/` and run on `ubuntu-latest`. That
image has no libicu, so a job that runs .NET must first
`apt-get install -y libicu-dev`.

GitHub (`arkane-systems/empire-time`) is a **push mirror**: every branch
and tag goes there, in public, and anything changed there is overwritten.
Never push to it. Its workflows are in `.github/workflows/`: `release.yml` runs
for a version tag, and `page.yml` puts up the web page. Gitea ignores that
folder, because `.gitea/workflows/` exists. **Never make a version tag** unless
Alistair asks for a release; see `docs/release.md`.

CI runs on pull requests to `master` and on pushes to `master`, not on
working branches. Run the same checks locally before pushing.

## Commands

```powershell
python tools/check_vectors.py            # vectors match their generator (as CI)
python tools/check_release.py            # versions and licences agree (as CI); add a tag to check for a release
python tools/check_vectors.py --write    # regenerate them after changing the generator

npm ci                                   # tools for TypeScript
npm run fix                              # format and lint; `npm run check` only reports, as CI
npm run build
npm test                                 # types, then every test. Build first: the page uses the built library
npm run build -w apps/web                # the page alone; then, to see it at http://localhost:8162/dist/
python -m http.server 8162 --bind 127.0.0.1 --directory apps/web
node --test libs/typescript/test/vectors.test.ts    # one file

cd libs/dotnet                           # C#; global.json there chooses the test runner
dotnet tool restore
dotnet build EmpireTime.slnx -c Release -p:ContinuousIntegrationBuild=true    # as CI
dotnet test --solution EmpireTime.slnx
dotnet test --solution EmpireTime.slnx --filter-class "*InstantTests"
dotnet jb cleanupcode EmpireTime.slnx --include="**/*.cs" --disable-settings-layers="GlobalAll;GlobalPerProduct;SolutionPersonal;ProjectPersonal"

cd libs/python                           # Python
uv sync
uv run ruff format
uv run ruff check --fix
uv run mypy
uv run pytest -q                         # everything; add a file name for part of it

# All three libraries against each other, from the root. --seed N for other cases.
dotnet build libs/dotnet/tools/ArkaneSystems.EmpireTime.CrossCheck -c Release
python tools/cross_check/cross_check.py
```

Do not redirect the generator's output with `>`: the shell may change its
encoding or line endings.
