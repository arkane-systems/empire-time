# Plan

The order of work, from the specification to a published clock. The
specification is [`spec/empire-time-spec.md`](../spec/empire-time-spec.md);
section numbers below refer to it.

**Now:** step 0.1, in review. **Next:** Alistair's answers to Q1 to Q5,
then step 1.1.

Each step is one branch and one pull request, and ends with its checks
passing in CI. The order of the libraries is the spec's (section 6), and
applications follow libraries, as Alistair asked.

## Where we start from

The vectors were checked on 2026-12-22 against a second implementation,
written from the spec's text alone. All 33 instants, 19 year starts and 14
leap years agreed. So did the year formula, compared with counting year by
year from -200 to 9100, and the conversion to milliseconds and back for
every moment of a cycle. The two UTC dates in section 1.2 are right.

So the vectors can be trusted, but they are thin. A library could pass them
all with a misspelt month. They never show:

- 5 of the 12 months, 10 of the 18 hours and watches, 3 of the 9 weekdays,
  or 5 of the 10 intercalary days (counting Calibration Day);
- the waning gibbous moon, or the lit fraction;
- week or season, which section 6 requires;
- anything for the parsers beyond ten bad compact strings: no bad long
  forms or weavetimes, and no odd but acceptable input.

Phase 1 mends this before three libraries are built on it.

## Questions for Alistair

Each has a proposed answer. A plain "yes to all" is enough to start.

| # | Question | Proposed answer | Needed by |
|---|---|---|---|
| Q1 | Section 6 asks for the **week**, but nothing says how weeks are numbered. | Week of the year, 1 to 37. Also the row within the month, 1 to 4, which the face's second ring needs (7.1). Both empty on Calibration Day; the row empty on every intercalary day. | 1.1 |
| Q2 | The long form may show the **weekday** (4.2), but where? | After the date: `8161, Telenith 26, Sulamis, Sunheight→34:55.4`. It then simply drops out on Calibration Day. | 1.1 |
| Q3 | Do parsers accept text with **parts left out**? | Yes in the long form: missing pulses or moment count as zero, and a weekday, if given, must be the right one. The compact form is always complete. | 1.1 |
| Q4 | How **forgiving** are parsers otherwise? All three must agree. | Accept accents in either Unicode form, and `’` for `'`. Be strict about the rest: capitals, padding, spaces, no `+` or extra zeros on years. | 1.1 |
| Q5 | What does a library's **instant** count? | Whole moments since the epoch. It is exact, simple, and fits a JavaScript `Number` for 18 million years either way. The cost: Earth time converted to Imperial and back can come out up to 62.7 ms earlier. | 1.1 |
| Q6 | Where will **readers** find it? Gitea is on the local network only, and the page must link to the libraries. | A public GitHub repository under `arkane-systems`, with GitHub Pages for the clock, and Gitea as the mirror, as for `h2s`. | 6.1 |
| Q7 | **Package names?** | `@arkane-systems/empire-time` (npm), `ArkaneSystems.EmpireTime` (NuGet), `empire-time` (PyPI). Not yet checked for availability. | 2.1 for the first; 6.1 to publish |
| Q8 | Is the **MIT licence** meant to cover the setting's names and text as well as the code? | Alistair's call. If not, a sentence in the README can say so. | 6.1 |

## Phase 0: the repository

**0.1 Repository.** `CLAUDE.md`, README, this plan, line endings and editor
settings, a check that the vectors match their generator, and CI to run it.

After the merge, protect `master` as in `bootstrap`: changes by pull
request only, and `CI / *` must pass.

## Phase 1: firm up the spec

**1.1 Settle the questions.** Write the answers to Q1 to Q5 into the spec,
marked **[project]**, and make it version 1.0.

**1.2 Widen the vectors.** Add to the generator, keeping what is there:

- `week`, week of the month and `season` in every instant's results, and the
  lit fraction, compared to within a stated tolerance;
- instants that between them show every name, token and phase;
- the spec's accepted forms (`↊`, `↋`, `a`, `b`, `+`, `-`, sortable
  weavetime), each with the instant it should give;
- bad long forms and bad weavetimes;
- calendar fields that must be refused, such as day 28 of a month, or
  Calibration Day in a normal year.

*Done when* a second implementation agrees with the wider vectors, and
changing any one name in it makes a test fail.

## Phase 2: TypeScript

First because the web page needs it. It also sets the names the other two
follow.

**2.1 Core.** The npm workspace and the package; the instant; conversion
to and from Unix milliseconds and `Date`; every calendar and time field;
construction from fields, with validation; adding cycles and differences;
the sweep of consecutive cycles from year -100 to 9000. CI job.

**2.2 Text, Underside and moon.** Formatting and parsing for the three
forms, with the options of section 4.1; Underside time; Seléne's phase;
round trips through every form.

**2.3 Names and notes.** `docs/api.md`, listing each type and operation
with its name in all three languages, agreed before C# begins. The
package's README, which explains the arrows.

*Technical notes.* `Number` is enough throughout: no `BigInt`. Estimate the
year directly rather than stepping from `floor(cycle / 333)`, which starts 7
years out today and further out for distant dates.

## Phase 3: C#

**3.1 Core.** The house style kit in `libs/dotnet`, the solution, the
library and its xUnit v3 tests; the same ground as 2.1. CI jobs for build
and test, and for style.

**3.2 Text, Underside and moon.** The same ground as 2.2, through .NET's own
parsing and formatting interfaces where they fit.

*Technical notes.* .NET 10. The instant is a small immutable value type over
`long`. Convert from ticks with the exact ratio in section 1.3; every
intermediate fits a `long` for all dates `DateTime` can hold. Converting to
`DateTimeOffset` outside years 1 to 9999 throws.

## Phase 4: Python

**4.1 Core** and **4.2 Text, Underside and moon.** The same ground again,
in `libs/python`, with `uv`, `pytest`, a type checker and a linter. CI job.
Aware `datetime` values only; naive ones are refused rather than guessed at.

**4.3 Cross-check.** A tool that gives the same few thousand random instants
and strings to all three libraries and compares the answers. This catches
what fixed vectors cannot, above all differences between the parsers. Runs
in CI from here on.

## Phase 5: the web page

Needs only phase 2, so it could be brought forward if Alistair would like a
clock to look at sooner.

**5.1 Design of the face.** Two or three drawn proposals for section 7.1, for
Alistair to choose from. They must answer the spec's hard questions: showing
day or night at a glance, where the intercalary cycles and Calibration Day
sit on the rings, and how rising and falling minutes are marked.

**5.2 The page, without the face.** A static page in `apps/web`, in plain
TypeScript and SVG with no framework. The digital readouts, the moon, the
legend for the arrows, and the layout for phones. Already a usable clock.

**5.3 The face.** The chosen design, drawn from the time on each repaint.

**5.4 Finish.** Text alternatives, reduced motion, contrast, keyboard use,
relative paths tested from a subdirectory, and a check on real phones.

*Done when* every "must have" in section 7 is met. Names stay in one
replaceable table, ready for ideographs later.

## Phase 6: release

**6.1 Public home.** As answered in Q6 to Q8. Move the workflows if the
repository moves.

**6.2 Publish.** Version 1.0 of the three packages from one tag, and the page
with its links to them. The libraries share a version number, tied to the
spec's.

## Later

Out of scope for now (section 8): holidays, when the list is complete;
Eldraeic script and ideographs; other worlds' calendars; the Windows widget
and the phone app, both on the C# library.
