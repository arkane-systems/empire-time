import assert from "node:assert/strict";
import { it } from "node:test";
import { ImperialInstant, MOMENTS_PER_CYCLE } from "../src/index.ts";

it("every moment of a cycle survives conversion to Unix time and to fields, and back", () => {
  const dawn = ImperialInstant.fromFields({ year: 8161, dayOfYear: 164 });
  let previous = dawn.toUnixMilliseconds() - 1;
  for (let moments = 0; moments < MOMENTS_PER_CYCLE; moments += 1) {
    const instant = dawn.addMoments(moments);
    const milliseconds = instant.toUnixMilliseconds();
    if (
      milliseconds <= previous ||
      !ImperialInstant.fromUnixMilliseconds(milliseconds).equals(instant) ||
      ImperialInstant.fromUnixMilliseconds(milliseconds - 1).equals(instant) ||
      !ImperialInstant.fromFields(instant.toFields()).equals(instant)
    ) {
      assert.fail(`Moment ${moments} does not survive.`);
    }
    previous = milliseconds;
  }
});
