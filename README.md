# Empire Time

Clocks and calendars as they are kept in the Empire of the Star, in the
Associated Worlds setting.

> `8161, Telenith 26, Sunheight→34:55.4`

This repository holds three libraries that convert between Earth time
and Imperial time, in TypeScript, C# and Python, and a web page with a
working Imperial clock.

**[See the clock.](https://arkane-systems.github.io/empire-time/)**

The libraries are on [npm](https://www.npmjs.com/package/@arkane-systems/empire-time),
[NuGet](https://www.nuget.org/packages/ArkaneSystems.EmpireTime) and
[PyPI](https://pypi.org/project/empire-time/). What comes next is in
[the plan](docs/plan.md).

| Path | What |
|---|---|
| [`spec/empire-time-spec.md`](spec/empire-time-spec.md) | How the time system works. The authority for everything here |
| [`spec/test-vectors.json`](spec/test-vectors.json) | Results that every library must reproduce |
| [`libs/typescript`](libs/typescript/README.md) | The TypeScript library |
| [`libs/dotnet`](libs/dotnet/README.md) | The C# library |
| [`libs/python`](libs/python/README.md) | The Python library |
| [`apps/web`](apps/web) | The web page |
| [`docs/api.md`](docs/api.md) | The libraries side by side |
| [`docs/designs/clock-faces`](docs/designs/clock-faces/README.md) | Three clock faces, by day and by night |
| [`docs/release.md`](docs/release.md) | How to make a release |
| [`docs/plan.md`](docs/plan.md) | The order of work, and the questions still open |

## Credits

The Empire of the Star, its calendar and its clocks belong to the
[Associated Worlds](https://eldraeverse.com/), a setting by Alistair Young.
The clock faces, the web page and the libraries were designed and written by
Claude, Anthropic's AI model, working with Alistair.

## Licence

The **code** is under the MIT licence; see [LICENSE](LICENSE). That is the
libraries, the web page, the drawings of the clock faces and the tools.

The **setting** is not. The Empire of the Star, its calendar, its names and what
they mean, and the text of the specification are © Alistair Young. Showing
Imperial time in your own programs is what the libraries are for, and needs no
further permission. Nor is any of this meant to put off anyone writing fan
fiction.
