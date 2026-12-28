import assert from "node:assert/strict";
import { test } from "node:test";
import { ImperialInstant, MOMENTS_PER_CYCLE, MOMENTS_PER_PULSE } from "@arkane-systems/empire-time";
import {
  CYCLE,
  GROUP,
  KILOPULSES,
  knotAt,
  knotFrom,
  MESH,
  PULSES,
  ripplesAt,
} from "../src/faces/weavespider-places.ts";
import { type Scene, Weaver } from "../src/faces/weavespider-walk.ts";
import { stateAt, stateOf } from "../src/state.ts";
import { everyCycle } from "./every-cycle.ts";

const PULSE_SECONDS = 325 / 432;
const FRAME = 1 / 60 / PULSE_SECONDS;

const pulsesOf = (text: string): number => ImperialInstant.parseWeavetime(text).moments / MOMENTS_PER_PULSE;
const weaveAt = (pulses: number) => {
  const moments = pulses * MOMENTS_PER_PULSE;
  return stateOf(ImperialInstant.fromMoments(Math.floor(moments)), moments - Math.floor(moments)).weave;
};
/** The knot the spider is at, from where it stands in the picture. */
const knotUnder = ({ spot }: Scene): number => knotFrom(PULSES, [spot[0] - PULSES.x, spot[1] - PULSES.y]);

/** Runs the spider at 60 frames a second, and says how it went. */
const film = (start: number, pulses: number, sleep = 0) => {
  const weaver = new Weaver();
  weaver.moveTo(weaveAt(start), true);
  const from = start + sleep;
  let late = 0;
  let farthest = 0;
  let previous: Scene | null = null;
  for (let now = from; now < from + pulses; now += FRAME) {
    const weave = weaveAt(now);
    const scene = weaver.moveTo(weave, true);
    if (previous !== null) {
      farthest = Math.max(farthest, Math.hypot(scene.spot[0] - previous.spot[0], scene.spot[1] - previous.spot[1]));
    }
    const right =
      scene.inStep &&
      scene.pulses.knots === weave.pulse &&
      scene.kilopulses.knots === weave.kilo &&
      scene.megapulses.knots === weave.mega;
    if (!right) {
      late = now - from;
    }
    assert.ok(Number.isFinite(scene.heading) && scene.stride >= 0 && scene.stride <= 1);
    previous = scene;
  }
  return { late, farthest };
};

test("the face reads the same as the library on every cycle of an ordinary year and a leap year", () => {
  for (const { text, state } of everyCycle()) {
    const scene = new Weaver().moveTo(state.weave, false);
    const [, mega, kilo, pulse] = state.instant.toWeavetimeString().split(".").map(Number);
    assert.deepEqual(
      [scene.megapulses.knots, scene.kilopulses.knots, scene.pulses.knots, knotUnder(scene)],
      [mega, kilo, pulse, pulse],
      `at ${text}`,
    );
    // One drop of dew for each dawn since the megapulse began.
    const megapulse = Math.floor(state.weave.pulses / GROUP ** 2) * GROUP ** 2 * MOMENTS_PER_PULSE;
    const dawns = state.instant.cycle - ImperialInstant.fromMoments(megapulse).cycle + 1;
    assert.equal(Math.floor(scene.kilopulses.knots / CYCLE) + 1, dawns, `at ${text}`);
  }
});

test("every knot of a web has a place of its own", () => {
  for (const pane of [PULSES, KILOPULSES]) {
    for (let knot = 0; knot < GROUP; knot++) {
      assert.equal(knotFrom(pane, knotAt(pane, knot)), knot);
    }
  }
});

test("dew settles only at dawn, and only on the upright spoke", () => {
  const start = pulsesOf("65.1022.0000.0000");
  for (let kilo = 0; kilo < GROUP; kilo += CYCLE) {
    const instant = ImperialInstant.fromMoments((start + kilo * GROUP) * MOMENTS_PER_PULSE);
    assert.equal(instant.moments % MOMENTS_PER_CYCLE, 0);
    assert.match(instant.toLongString(), /, Mistful←0:00\.0$/);
    assert.ok(Math.abs(knotAt(KILOPULSES, kilo)[0]) < 0.01);
  }
});

test("in an ordinary minute the spider is always in step, and never leaps", () => {
  const { late, farthest } = film(pulsesOf("65.1022.1168.0140"), 72);
  assert.equal(late, 0);
  assert.ok(farthest < 1);
});

test("the spider carries each finished web on, and is soon back in step", () => {
  // It sets out three pulses after the film begins.
  for (const [start, most] of [
    ["65.1022.1168.1725", 14],
    ["65.1022.1727.1725", 25],
    ["65.1727.1727.1725", 27],
  ] as const) {
    const { late, farthest } = film(pulsesOf(start), 40);
    assert.ok(late > 3 && late < most, `${start}: ${late}`);
    assert.ok(farthest < 8, `${start}: ${farthest}`);
  }
});

test("a finished web hangs until it is rolled up, and is tied on as one knot", () => {
  const start = pulsesOf("65.1022.1169.0000");
  const weaver = new Weaver();
  weaver.moveTo(weaveAt(start - 1), true);
  const scenes = Array.from({ length: 1100 }, (_, i) => weaver.moveTo(weaveAt(start + i / 100), true));
  assert.deepEqual(scenes[0]?.pulses, { knots: GROUP, rolled: 0 });
  assert.equal(scenes[0]?.kilopulses.knots, 1168);
  const rolling = scenes.map(({ pulses }) => pulses.rolled).filter((rolled) => rolled > 0);
  assert.deepEqual(
    rolling,
    [...rolling].sort((a, b) => a - b),
  );
  const tied = scenes.findIndex(({ kilopulses }) => kilopulses.knots === 1169);
  const carried = scenes.map((scene) => scene.carried);
  assert.ok(carried.slice(0, tied).includes(1) && carried[tied] === 0, "the ball is gone when the knot is tied");
  assert.ok(scenes.every(({ kilopulses }, i) => kilopulses.knots === (i < tied ? 1168 : 1169)));
});

test("after a sleep the spider hurries to catch up", () => {
  const start = pulsesOf("65.1022.1168.0300");
  for (const [from, sleep] of [
    [start, 797.5],
    [start + 1000, 2000.3],
    [start + 1427, 9],
    [start, 3e6],
  ] as const) {
    const { late } = film(from, 16, sleep);
    assert.ok(late > 0.2 && late < 9, `after ${sleep}: ${late}`);
  }
});

test("when the clock is put back, the webs are simply right", () => {
  assert.equal(film(pulsesOf("65.1022.1168.1300"), 3, -500).late, 0);
});

test("with less motion nothing moves within a pulse, and there are no journeys", () => {
  const weaver = new Weaver();
  const start = pulsesOf("65.1022.1168.1726");
  for (let i = 0; i < 40; i++) {
    const weave = weaveAt(start + i / 10);
    const scene = weaver.moveTo(weave, false);
    assert.ok(scene.inStep && !scene.spinning && scene.carried === 0);
    assert.deepEqual([scene.pulses.knots, knotUnder(scene)], [weave.pulse, weave.pulse]);
  }
});

test("each ripple reaches the spider as its knot is tied, and passes on without a jump", () => {
  for (const pulse of [0, 7, 1063, 1727]) {
    const [, passing] = ripplesAt(pulse, 0);
    const [x, y] = knotAt(PULSES, pulse);
    assert.ok(Math.abs(passing.front - (x * passing.from[0] + y * passing.from[1])) < 1e-9);
    const [coming] = ripplesAt(pulse, 1 - 1e-9);
    const [, arrived] = ripplesAt((pulse + 1) % GROUP, 0);
    assert.deepEqual(coming.from, arrived.from);
    assert.ok(Math.abs(coming.front - arrived.front) < 1e-3);
  }
});

test("the mesh is one network", () => {
  const joined = new Set([MESH.beacons[0]?.join()]);
  for (let size = 0; size !== joined.size; ) {
    size = joined.size;
    for (const [a, b] of MESH.links) {
      if (joined.has(a.join()) || joined.has(b.join())) {
        joined.add(a.join()).add(b.join());
      }
    }
  }
  assert.equal(joined.size, MESH.beacons.length);
});

test("the state at an Earth time is the library's, with the part of a pulse besides", () => {
  let seed = 1;
  for (let i = 0; i < 5000; i++) {
    seed = (seed * 48271) % 2147483647;
    const milliseconds = seed * 1000 + (seed % 997);
    const { instant, weave } = stateAt(milliseconds);
    assert.equal(instant.moments, ImperialInstant.fromUnixMilliseconds(milliseconds).moments);
    assert.equal(weave.pulses, Math.floor(instant.moments / MOMENTS_PER_PULSE));
    assert.equal(Math.floor(weave.part * MOMENTS_PER_PULSE + 1e-4), instant.moments % MOMENTS_PER_PULSE);
  }
});
