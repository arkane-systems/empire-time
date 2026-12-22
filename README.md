# Empire Time

Clocks and calendars as they are kept in the Empire of the Star, in the
Associated Worlds setting.

> `8161, Telenith 26, Sunheight→34:55.4`

This repository will hold three libraries that convert between Earth time
and Imperial time, in TypeScript, C# and Python, and a web page with a
working Imperial clock.

**Status:** the specification, its test vectors and the TypeScript library
are written; nothing is published yet. See [the plan](docs/plan.md).

| Path | What |
|---|---|
| [`spec/empire-time-spec.md`](spec/empire-time-spec.md) | How the time system works. The authority for everything here |
| [`spec/test-vectors.json`](spec/test-vectors.json) | Results that every library must reproduce |
| [`libs/typescript`](libs/typescript/README.md) | The TypeScript library |
| [`docs/api.md`](docs/api.md) | The libraries side by side |
| [`docs/plan.md`](docs/plan.md) | The order of work, and the questions still open |

## Licence

MIT; see [LICENSE](LICENSE).
