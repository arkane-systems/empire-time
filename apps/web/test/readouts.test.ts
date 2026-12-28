import assert from "node:assert/strict";
import { test } from "node:test";
import { ImperialInstant } from "@arkane-systems/empire-time";
import { hourStrip } from "../src/hour-strip.ts";
import { moonPath } from "../src/moon.ts";
import { readouts } from "../src/readouts.ts";
import { stateOf } from "../src/state.ts";

const local = {
  date: new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }),
  time: new Intl.DateTimeFormat("en-GB", { timeStyle: "medium", timeZone: "UTC" }),
};
const read = (text: string) => readouts(stateOf(ImperialInstant.parseLong(text)), local);

test("the readouts of an ordinary day", () => {
  assert.deepEqual(read("8161, Midyear's Day, Mistful←0:00.0"), {
    time: "Mistful←0:00",
    date: "8161, Midyear's Day, Fyrmis",
    season: "Mélihas, the season of Fire; week 19 of the year",
    underside: "Wineglass←0:00",
    weavetime: "65.1022.1368.0000",
    compact: "8161:167:MST←00:00",
    localDate: "25 December 2026",
    localTime: "15:04:33",
    moon: "waxing crescent, 20% lit",
  });
});

test("Calibration Day has no weekday and no week", () => {
  const out = read("8163, Calibration Day, Sunheight→3:00.0");
  assert.equal(out.date, "8163, Calibration Day");
  assert.equal(out.season, "Mélihas, the season of Fire; in no week");
});

test("no readout shows moments", () => {
  const { time, underside, compact } = read("8161, Telenith 26, Sunheight→34:55.B");
  assert.deepEqual([time, underside, compact], ["Sunheight→34:55", "Restful→34:55", "8161:164:SHT→34:55"]);
});

test("the hill rises to the name of the hour and falls away from it", () => {
  const at = (text: string) => hourStrip(stateOf(ImperialInstant.parseLong(`8161, Telenith 26, ${text}`)));
  assert.deepEqual(at("Courtly←0:00.0"), { x: 0, y: 170, name: "Courtly", peak: "36" });
  assert.deepEqual(at("Courtly→36:00.0"), { x: 320, y: 50, name: "Courtly", peak: "36" });
  assert.deepEqual(at("Restful→72:00.0"), { x: 320, y: 50, name: "Restful", peak: "72" });
  assert.deepEqual(at("Restful→36:00.0"), { x: 480, y: 110, name: "Restful", peak: "72" });
});

test("the state agrees with the library's fields through a whole cycle", () => {
  const dawn = ImperialInstant.parseLong("8161, Telenith 26, Mistful←0:00.0");
  for (let step = 0; step < 1492992; step += 997) {
    const { fields, unit, minute, night } = stateOf(dawn.addMoments(step));
    const centre = night ? 72 : 36;
    const elapsed = Math.floor(unit * centre * 2 + 1e-6);
    assert.equal(fields.rising ? fields.minute : centre * 2 - fields.minute, elapsed);
    assert.ok(minute >= 0 && minute < 1);
  }
});

test("the moon is lit on the right while it waxes, and on the left while it wanes", () => {
  assert.equal(moonPath(0.125, 40), "M0 -40A40 40 0 0 1 0 40A28.28 40 0 0 0 0 -40Z");
  assert.equal(moonPath(0.375, 40), "M0 -40A40 40 0 0 1 0 40A28.28 40 0 0 1 0 -40Z");
  assert.equal(moonPath(0.625, 40), "M0 -40A40 40 0 0 0 0 40A28.28 40 0 0 0 0 -40Z");
  assert.equal(moonPath(0.875, 40), "M0 -40A40 40 0 0 0 0 40A28.28 40 0 0 1 0 -40Z");
});
