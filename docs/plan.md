# Plan

The order of work, from the specification to a published clock. The
specification is [`spec/empire-time-spec.md`](../spec/empire-time-spec.md);
section numbers below refer to it.

**Now:** step 6.2, version 1.0.0, released as soon as it is ready and not held
for Midyear's Day, by Alistair's choice. **Next:** the list under "Later".

Each step is one branch and one pull request, and ends with its checks
passing in CI. The order of the libraries is the spec's (section 6), and
applications follow libraries, as Alistair asked.

## Questions for Alistair

None are open.

### Answered

All decided by Alistair, 2026-12-22; all but Q6 and Q9 as proposed. The npm package
is `@arkane-systems/empire-time` and its scope is claimed.

| # | Question | Answer | In the spec |
|---|---|---|---|
| Q1 | How are weeks numbered? | 1 to 37 in the year, and 1 to 4 in the month | 2.4 |
| Q2 | Where does the weekday go in the long form? | After the date | 4.2 |
| Q3 | Do parsers accept incomplete text? | In the long form only; missing parts are zero | 4.5 |
| Q4 | How forgiving are parsers otherwise? | Either Unicode form of accents, and `’`; nothing else | 4.5 |
| Q5 | What does an instant count? | Whole moments since the epoch | 6 |
| Q6 | Where will readers find it? | On GitHub, at `arkane-systems/empire-time`: a push mirror of Gitea, set up 2026-12-22. Readers seeing the working branches is fine | — |
| Q7 | What are the packages called? | `@arkane-systems/empire-time` (npm), `ArkaneSystems.EmpireTime` (NuGet), `empire-time` (PyPI) | — |
| Q9 | Which face does the web clock have? | The water garden first. All three designs are kept, for the apps and for a choice of face later | — |
| Q8 | Does the MIT licence cover the setting's names and text? | No, only the code. The rest is © Alistair Young, claimed but not so strictly as to deter fan writers | Its first lines |

## Phase 0: the repository

**0.1 Repository.** `CLAUDE.md`, README, this plan, line endings and editor
settings, a check that the vectors match their generator, and CI to run it.

Merged 2026-12-22. `master` is protected as in `bootstrap`: changes by pull
request only, and `CI / *` must pass.

## Phase 1: firm up the spec

One pull request for both steps, since the vectors follow from the answers.

**1.1 Settle the questions.** The answers to Q1 to Q5 written into the spec,
which becomes version 1.0.

**1.2 Widen the vectors.** The first vectors were right but thin: a library
could pass them with a misspelt month. They now show every name, token and
moon phase, week and season, text that parsers must accept or reject, and
calendar fields that must be refused.

Checked on 2026-12-22 against a second implementation written from the spec's
text alone: everything agreed, every form survived a round trip, and
changing any one of the 81 names in it was caught. None of the first results
changed.

## Phase 2: TypeScript

First because the web page needs it. It also sets the names the other two
follow.

**2.1 Core.** The npm workspace and the package; the instant; conversion
to and from Unix milliseconds and `Date`; every calendar and time field;
construction from fields, with validation; adding cycles and differences;
the sweep of consecutive cycles from year -100 to 9000. CI job. The package
is marked private until 6.2, so that it cannot be published by accident.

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

**3.2 Text, Underside and moon.** The same ground as 2.2, with `Parse` and
`TryParse` in .NET's manner. Not `IParsable`: there are three text forms, and
it has room for one.

*Technical notes.* .NET 10. The instant is a small immutable value type over
`long`. Convert from ticks with the exact ratio in section 1.3; every
intermediate fits a `long` for all dates `DateTime` can hold. Converting to
`DateTimeOffset` outside years 1 to 9999 throws.

## Phase 4: Python

**4.1 Core** and **4.2 Text, Underside and moon.** The same ground again,
in `libs/python`, with `uv`, `pytest`, a type checker and a linter. CI job. One
pull request for both, since each is small.
Aware `datetime` values only; naive ones are refused rather than guessed at.

**4.3 Cross-check.** `tools/cross_check` gives the same 50,000 random instants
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

Three were drawn as working clocks, and all are kept in
[`docs/designs/clock-faces`](designs/clock-faces/README.md). Alistair chose
the water garden for the first web clock on 2026-12-22. Its answers to what
the spec leaves open belong to that design, not to the canon: dawn is at the
foot of the dial, and a name sits in the middle of its hour.

**5.2 The page, without the face.** A static page in `apps/web`, in plain
TypeScript and SVG with no framework. The digital readouts, the moon, the
legend for the arrows, and the layout for phones. Already a usable clock.

There is no bundler either: `tsc` writes the modules, an import map says where
the library is, and `build.mjs` copies in the library and the fonts. The page
loads nothing from any other site.

**5.3 The face.** The water garden, drawn from the time on each repaint. It
stays behind one small interface, so that other faces can be added later.

Where each part stands is worked out apart from the drawing, so the tests can
read the clock as a reader would. They do so on every cycle of an ordinary
year and a leap year, by day and by night, and compare it with the library.

**5.4 Finish.** Text alternatives, reduced motion, contrast, keyboard use,
relative paths tested from a subdirectory, and a check on real phones.

Alistair tried the page on an older iPhone on 2026-12-22: the lettering on the
rings is small but readable. The page shows no moments, at their request: they
change too fast to read or copy, and are in base 12 beside numbers in base 10.
Months and jewels have tooltips, and the same names and meanings are listed on
the page for keyboards and screen readers.

*Done when* every "must have" in section 7 is met. Names stay in one
replaceable table, ready for ideographs later.

## Phase 6: release

**6.1 Public home.** Workflows in `.github/workflows/` that GitHub runs from
what the mirror pushes: one to publish the packages when a version tag
arrives, one to put the page on GitHub Pages. Everyday CI stays on Gitea;
check that Gitea ignores that folder. Pages must be deployed by the workflow
and not from a branch made on GitHub, which the mirror would overwrite.

Written on 2026-12-22, and rehearsed in a throwaway copy as version 1.0.0: all
three packages built and passed their tests. How it works, and what must be set
up first, is in [`release.md`](release.md). A tag cannot publish anything until
the marks against accidental publishing are taken out, in step 6.2.

**6.2 Publish.** Version 1.0 of the three packages from one tag, and the page
with its links to them. The libraries share a version number, tied to the
spec's.

## Later

**A choice of face:** the lift lobby and the wireless in the desktop and phone
apps, and then as an option on the web page.

**A weavetime face:** a fourth choice, to be designed when the apps get their
themes. This is Alistair's idea, of 2026-12-22. The first three faces are all
Imperial Standard Time clocks, with weavetime among the readouts beneath. This
one turns that round: weavetime is what the face shows, and IST is one of the
readouts. The style is digital and of cyberspace, but still elegant, for those
who live on the dataweave rather more than in the physical world.

Notes for whoever designs it:

- Weavetime has a rhythm of its own (section 4.4). A kilopulse is 21 minutes
  40 seconds, a megapulse is 24 cycles, and a gigapulse is about 124 Imperial
  years. A cycle is 72 kilopulses. Each group counts 1,728, which is 12³.
- It has no day or night, no rising or falling, and no calendar, so nothing on
  the face needs to show them.
- The readouts must then depend on the face. The page now always puts IST
  first.

Out of scope for now (section 8): holidays, when the list is complete;
Eldraeic script and ideographs; other worlds' calendars; the Windows widget
and the phone app, both on the C# library.
