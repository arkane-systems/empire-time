import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatTime, ImperialInstant, MOMENTS_PER_PULSE } from "../src/index.ts";
import { vectors } from "./vectors.ts";

const PARSERS = {
  long: ImperialInstant.parseLong,
  compact: ImperialInstant.parseCompact,
  weavetime: ImperialInstant.parseWeavetime,
};

/** Text with every character that is not plain ASCII written out, so that lookalikes can be told apart. */
function visible(text: string): string {
  return JSON.stringify(text).replaceAll(
    /[^ -~]/g,
    (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

describe("writing and reading back", () => {
  for (const { label, expected } of vectors.instants) {
    it(label, () => {
      const instant = ImperialInstant.fromMoments(expected.moments);
      assert.equal(instant.toLongString(), expected.long);
      assert.equal(String(instant), expected.long);
      assert.equal(instant.toLongString({ weekday: true }), expected.long_weekday);
      assert.equal(instant.toCompactString(), expected.compact);
      assert.equal(instant.toCompactString({ arrows: "ascii" }), expected.compact_ascii);
      assert.equal(instant.toWeavetimeString(), expected.weavetime);
      assert.equal(instant.toWeavetimeString({ padded: true }), expected.weavetime_padded);
      assert.equal(formatTime(instant.toUndersideTime()), expected.underside_time);

      for (const text of [expected.long, expected.long_weekday]) {
        assert.ok(ImperialInstant.parseLong(text).equals(instant), text);
      }
      for (const text of [expected.compact, expected.compact_ascii]) {
        assert.ok(ImperialInstant.parseCompact(text).equals(instant), text);
      }
      for (const text of [expected.weavetime, expected.weavetime_padded]) {
        assert.equal(instant.momentsSince(ImperialInstant.parseWeavetime(text)), expected.moment, text);
      }
    });
  }
});

describe("text that must be accepted", () => {
  assert.ok(vectors.valid_text.length > 0);
  for (const { format, text, moments, note } of vectors.valid_text) {
    it(`${format}: ${note}: ${visible(text)}`, () => {
      assert.equal(PARSERS[format](text).moments, moments);
    });
  }
});

describe("text that must be refused", () => {
  for (const format of ["long", "compact", "weavetime"] as const) {
    assert.ok(vectors[`invalid_${format}`].length > 0);
    for (const text of vectors[`invalid_${format}`]) {
      it(`${format}: ${visible(text)}`, () => {
        assert.throws(
          () => PARSERS[format](text),
          (error) => error instanceof SyntaxError || error instanceof RangeError,
        );
      });
    }
  }

  it("says whether the form or the value is wrong", () => {
    assert.throws(() => ImperialInstant.parseCompact("today"), SyntaxError);
    assert.throws(() => ImperialInstant.parseCompact("8161:334:SHT→34:55.4"), RangeError);
    assert.throws(() => ImperialInstant.parseLong("today"), SyntaxError);
    assert.throws(() => ImperialInstant.parseLong("8161, Telenith 28, Sunheight→34:55.4"), RangeError);
    assert.throws(() => ImperialInstant.parseWeavetime("today"), SyntaxError);
    assert.throws(() => ImperialInstant.parseWeavetime("65.1728.0000.0000"), RangeError);
  });

  it("includes values beyond the range of an instant", () => {
    const huge = "9".repeat(400);
    for (const year of ["20000000", "-20000000", "9007199254740993", huge, `-${huge}`]) {
      assert.throws(() => ImperialInstant.parseCompact(`${year}:001:MST←00:00.0`), RangeError);
      assert.throws(() => ImperialInstant.parseLong(`${year}, Yearsdawn Day, Mistful←0`), RangeError);
      assert.throws(() => ImperialInstant.parseWeavetime(`${year}.0000.0000.0000`), RangeError);
    }
    assert.throws(() => ImperialInstant.parseLong(`8161, Telenith ${huge}, Sunheight→34`), RangeError);
    assert.throws(() => ImperialInstant.parseLong(`8161, Telenith 26, Sunheight→${huge}`), RangeError);
  });
});

describe("options", () => {
  // Eleven moments into a falling minute, and ten into a rising one.
  const falling = ImperialInstant.parseLong("8161, Telenith 26, Sunheight→3:07.B");
  const rising = ImperialInstant.parseLong("8161, Telenith 26, Restful←40:00.A");

  it("chooses arrows and digits independently", () => {
    assert.equal(falling.toCompactString({ arrows: "ascii" }), "8161:164:SHT-03:07.B");
    assert.equal(falling.toCompactString({ momentDigits: "turned" }), "8161:164:SHT→03:07.↋");
    assert.equal(rising.toCompactString({ arrows: "ascii", momentDigits: "turned" }), "8161:164:RST+40:00.↊");
    assert.equal(
      rising.toLongString({ arrows: "ascii", momentDigits: "turned" }),
      "8161, Telenith 26, Restful+40:00.↊",
    );
    assert.equal(rising.toLongString({ arrows: "unicode", momentDigits: "letters" }), String(rising));
  });

  it("cuts off smaller units without rounding", () => {
    assert.equal(falling.toLongString({ precision: "pulse" }), "8161, Telenith 26, Sunheight→3:07");
    assert.equal(falling.toLongString({ precision: "minute" }), "8161, Telenith 26, Sunheight→3");
    assert.equal(
      falling.toLongString({ precision: "minute", weekday: true, arrows: "ascii" }),
      "8161, Telenith 26, Sulamis, Sunheight-3",
    );
    const lastOfMinute = ImperialInstant.parseLong("8161, Telenith 26, Mistful←0:71.B");
    assert.equal(formatTime(lastOfMinute.toFields(), { precision: "minute" }), "Mistful←0");
  });

  it("pads weavetime so that it sorts", () => {
    const instants = [0, 9, 10, 99, 1000].map((gigapulses) =>
      ImperialInstant.parseWeavetime(`${gigapulses}.0000.0000.0001`),
    );
    const padded = instants.map((instant) => instant.toWeavetimeString({ padded: true }));
    assert.deepEqual([...padded].sort(), padded);
    assert.equal(padded[1], "0009.0000.0000.0001");
  });
});

it("a wide sample of instants survives every form and choice of symbols", () => {
  const first = ImperialInstant.fromFields({ year: -100, dayOfYear: 1 }).moments;
  const last = ImperialInstant.fromFields({ year: 9001, dayOfYear: 1 }).moments;
  // A prime step, so that the sample falls on every kind of day and time.
  for (let moments = first; moments < last; moments += 104_729_011) {
    const instant = ImperialInstant.fromMoments(moments);
    for (const arrows of ["unicode", "ascii"] as const) {
      for (const momentDigits of ["letters", "turned"] as const) {
        const texts = [
          instant.toLongString({ arrows, momentDigits }),
          instant.toLongString({ arrows, momentDigits, weekday: true }),
        ];
        for (const text of [...texts, ...texts.map((composed) => composed.normalize("NFD"))]) {
          assert.equal(ImperialInstant.parseLong(text).moments, moments, text);
        }
        const compact = instant.toCompactString({ arrows, momentDigits });
        assert.equal(ImperialInstant.parseCompact(compact).moments, moments, compact);
      }
    }
    for (const padded of [false, true]) {
      const weavetime = instant.toWeavetimeString({ padded });
      const pulse = Math.floor(moments / MOMENTS_PER_PULSE) * MOMENTS_PER_PULSE;
      assert.equal(ImperialInstant.parseWeavetime(weavetime).moments, pulse, weavetime);
    }
  }
});
