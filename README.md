# Empire Time

Clocks and calendars as they are kept in the Empire of the Star, in the
Associated Worlds setting.

> `8161, Telenith 26, Sunheight→34:55.4`

This repository holds three libraries that convert between Earth time
and Imperial time, in TypeScript, C# and Python, and a web page with a
working Imperial clock.

**Status:** the specification, its test vectors and the three libraries are
written, and the web page is being built. Nothing is published yet. See [the plan](docs/plan.md).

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
| [`docs/plan.md`](docs/plan.md) | The order of work, and the questions still open |

## Licence

MIT; see [LICENSE](LICENSE).
