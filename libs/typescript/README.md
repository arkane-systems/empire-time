# @arkane-systems/empire-time

Time and dates as they are kept in the Empire of the Star, from the
Associated Worlds setting. No dependencies; works in browsers and Node.

```
npm install @arkane-systems/empire-time
```

```ts
import { formatTime, ImperialInstant, MONTHS } from "@arkane-systems/empire-time";

const now = ImperialInstant.now();
const { year, month, dayOfMonth, intercalary, name, rising, minute } = now.toFields();

// Ten cycles are in no month: they have an `intercalary` name instead.
const date = month === null ? intercalary : `${MONTHS[month - 1]?.name} ${dayOfMonth}`;

const midyear = ImperialInstant.fromFields({ year: 8161, intercalary: "Midyear's Day" });
midyear.toDate(); // 2026-12-25T15:04:33.000Z
midyear.addCycles(1).toFields().intercalary; // "2nd Periast"
```

There are three text forms. Each can be read back.

```ts
const instant = ImperialInstant.parseLong("8161, Telenith 26, Sunheight→34:55.4");

instant.toLongString({ weekday: true, precision: "minute" }); // "8161, Telenith 26, Sulamis, Sunheight→34"
instant.toCompactString({ arrows: "ascii" }); //                 "8161:164:SHT-34:55.4"
instant.toWeavetimeString(); //                                  "65.1022.1168.1063"

formatTime(instant.toUndersideTime()); // "Restful→34:55.4"
instant.toMoonPhase().name; //            "new"
```

- The arrow points **towards** the name on its left (`←`, or `+`) while minutes
  rise, and **away** from it (`→`, or `-`) while they fall.
- An instant counts whole moments, about 62.7 ms each, since the Harmonious
  Epoch. Going from a `Date` to an instant and back can give a time up to a
  moment earlier.
- Minutes **rise** towards the centre of an hour or watch, then **fall** away
  from it, counting down. Pulses and moments always count up.
- Anything out of range throws a `RangeError`. Text that is not in the form
  asked for throws a `SyntaxError`.

How it all works is in the [specification](https://github.com/arkane-systems/empire-time/blob/master/spec/empire-time-spec.md).

## Licence

The code is under the MIT licence. The setting, with its calendar and names, is
© Alistair Young; showing Imperial time with this library needs no further
permission.
