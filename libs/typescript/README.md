# @arkane-systems/empire-time

Time and dates as they are kept in the Empire of the Star, from the
Associated Worlds setting. No dependencies; works in browsers and Node.

Not published yet. So far it has instants, dates and times; text formats,
Underside time and the moon come next.

```ts
import { ImperialInstant, MONTHS } from "@arkane-systems/empire-time";

const now = ImperialInstant.now();
const { year, month, dayOfMonth, intercalary, name, rising, minute } = now.toFields();

// Ten cycles are in no month: they have an `intercalary` name instead.
const date = month === null ? intercalary : `${MONTHS[month - 1]?.name} ${dayOfMonth}`;

const midyear = ImperialInstant.fromFields({ year: 8161, intercalary: "Midyear's Day" });
midyear.toDate(); // 2026-12-25T15:04:33.000Z
midyear.addCycles(1).toFields().intercalary; // "2nd Periast"
```

- An instant counts whole moments, about 62.7 ms each, since the Harmonious
  Epoch. Going from a `Date` to an instant and back can give a time up to a
  moment earlier.
- Minutes **rise** towards the centre of an hour or watch, then **fall** away
  from it, counting down. Pulses and moments always count up.
- Anything out of range throws a `RangeError`.

How it all works is in the [specification](../../spec/empire-time-spec.md).
