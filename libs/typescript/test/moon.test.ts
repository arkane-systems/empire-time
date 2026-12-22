import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FULL_MOON_REFERENCE_MOMENTS,
  ImperialInstant,
  MOMENTS_PER_CYCLE,
  MOMENTS_PER_LUNATION,
  MOON_PHASES,
} from "../src/index.ts";
import { vectors } from "./vectors.ts";

describe("Seléne's phase", () => {
  it("has the constants and names", () => {
    assert.equal(FULL_MOON_REFERENCE_MOMENTS, vectors.constants.full_moon_reference_moments);
    assert.equal(MOMENTS_PER_LUNATION, vectors.constants.lunation_moments);
    assert.deepEqual(MOON_PHASES, vectors.names.moon_phases);
  });

  for (const { label, expected } of vectors.instants) {
    it(label, () => {
      const moon = ImperialInstant.fromMoments(expected.moments).toMoonPhase();
      assert.equal(moon.ageMoments, expected.moon_age_moments);
      assert.equal(moon.name, expected.moon_phase);
      assert.ok(Math.abs(moon.lit - expected.moon_lit) < 1e-9);
      assert.equal(moon.phase, expected.moon_age_moments / MOMENTS_PER_LUNATION);
    });
  }

  it("changes name an eighth of a lunation apart, half way between phases", () => {
    const eighth = MOMENTS_PER_LUNATION / 8;
    const newMoon = FULL_MOON_REFERENCE_MOMENTS - MOMENTS_PER_LUNATION / 2;
    MOON_PHASES.forEach((name, index) => {
      const start = ImperialInstant.fromMoments(newMoon + index * eighth - eighth / 2);
      assert.equal(start.toMoonPhase().name, name);
      assert.equal(start.addMoments(eighth - 1).toMoonPhase().name, name);
      assert.notEqual(start.addMoments(-1).toMoonPhase().name, name);
    });
  });

  it("is exact at the ends of the range", () => {
    for (const moments of [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]) {
      const age = (BigInt(moments) - 496_793_088n + 10_077_696n) % 20_155_392n;
      const expected = Number(age < 0n ? age + 20_155_392n : age);
      assert.equal(ImperialInstant.fromMoments(moments).toMoonPhase().ageMoments, expected);
    }
  });
});

describe("Underside time", () => {
  it("is half a cycle from Upperside time, through the whole cycle", () => {
    for (let moments = 0; moments < MOMENTS_PER_CYCLE; moments += 97) {
      const instant = ImperialInstant.fromMoments(moments);
      const { name, rising, minute, pulse, moment } = instant.addMoments(MOMENTS_PER_CYCLE / 2).toFields();
      assert.deepEqual(instant.toUndersideTime(), { name, rising, minute, pulse, moment });
    }
  });
});
