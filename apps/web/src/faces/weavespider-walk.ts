import { at, clamp, modulo, type Point } from "./kit.ts";
import {
  GROUP,
  inPicture,
  KILOPULSES,
  knotAngle,
  knotAt,
  MEGAPULSES,
  type Pane,
  PULSES,
  ROAD,
  type Thread,
} from "./weavespider-places.ts";

// What the weavespider does. It ties a knot for each pulse. When a web is finished it rolls the web up, carries it to
// the next window and ties it on there as one knot, then hurries back to catch up with the time.

const SECONDS_PER_PULSE = 325 / 432;
/** A gap in the time, in pulses, that means the page has been asleep. */
const ASLEEP = 4;
/** How far a web turns as it is rolled up, in degrees, and how much smaller it gets. */
export const ROLL_TURN = 260;
export const ROLL_SHRINK = 0.95;
/** The spider's size in the great window, and in the small ones. */
const BIG = 0.92;
const LITTLE = 0.62;

const smooth = (x: number): number => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
/** The spider ties for the first fifth of a pulse, then walks to where the next knot goes. */
const step = (part: number): number => smooth((part - 0.2) / 0.8);

type Path = (t: number) => Point;
const straight =
  ([a, b]: Point, [c, d]: Point): Path =>
  (t) => [a + (c - a) * t, b + (d - b) * t];
const along =
  ([a, b, c]: Thread): Path =>
  (t) => {
    const bend = (k: 0 | 1): number => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k];
    return [bend(0), bend(1)];
  };
const backwards =
  (path: Path): Path =>
  (t) =>
    path(1 - t);
const rollingIn =
  (pane: Pane): Path =>
  (t) =>
    inPicture(pane, at(pane.hub * (1 - ROLL_SHRINK * smooth(t)), ROLL_TURN * smooth(t)));
const knotIn = (pane: Pane, knot: number): Point => inPicture(pane, knotAt(pane, knot));

export type WebName = "pulses" | "kilopulses" | "megapulses";
interface Stage {
  readonly from: number;
  readonly length: number;
  readonly path: Path;
  readonly scale: readonly [number, number];
  readonly carrying: boolean;
  readonly rolls?: WebName;
  readonly ties?: WebName;
}
interface Journey {
  readonly stages: readonly Stage[];
  readonly length: number;
  /** When a web is tied on, or has been rolled up. Never, if this journey does not do it. */
  readonly tied: (web: WebName) => number;
  readonly rolled: (web: WebName) => number;
}

/** The whole journey, when a kilopulse begins. If the web of kilopulses is finished too, that is carried on in its turn. */
const journeyFor = (kilo: number, mega: number): Journey => {
  const stages: Stage[] = [];
  let length = 0;
  const add = (pulses: number, path: Path, more: Partial<Stage> = {}): void => {
    stages.push({ from: length, length: pulses, path, scale: [LITTLE, LITTLE], carrying: false, ...more });
    length += pulses;
  };
  const [toKilo, toMega] = [along(ROAD.short), along(ROAD.long)];
  const big = { scale: [BIG, BIG] } as const;
  const carrying = true;

  add(2.2, rollingIn(PULSES), { ...big, rolls: "pulses" });
  add(1.4, straight(rollingIn(PULSES)(1), toKilo(0)), { ...big, carrying });
  add(0.7, toKilo, { scale: [BIG, LITTLE], carrying });
  // A finished web's last knot is the 1,728th, which begins the next one.
  const kiloKnot = knotIn(KILOPULSES, kilo || GROUP);
  add(0.8, straight(toKilo(1), kiloKnot), { carrying });
  add(0.8, () => kiloKnot, { carrying, ties: "kilopulses" });
  if (kilo === 0) {
    add(1.8, rollingIn(KILOPULSES), { rolls: "kilopulses" });
    add(0.6, straight(rollingIn(KILOPULSES)(1), toMega(0)), { carrying });
    add(2.6, toMega, { carrying });
    let from = knotIn(MEGAPULSES, mega || GROUP);
    const megaKnot = from;
    add(0.8, straight(toMega(1), megaKnot), { carrying });
    add(0.8, () => megaKnot, { carrying, ties: "megapulses" });
    if (mega === 0) {
      // Only the figure holds gigapulses, so this web is simply gone.
      add(1.8, rollingIn(MEGAPULSES), { rolls: "megapulses" });
      from = rollingIn(MEGAPULSES)(1);
    }
    add(0.7, straight(from, toMega(1)));
    add(2.4, backwards(toMega));
    add(0.8, straight(toMega(0), toKilo(1)));
  } else {
    add(0.7, straight(kiloKnot, toKilo(1)));
  }
  add(0.7, backwards(toKilo), { scale: [LITTLE, BIG] });
  add(1.9, straight(toKilo(0), knotIn(PULSES, 0)), big);

  const endOf = (stage: Stage | undefined): number =>
    stage === undefined ? Number.POSITIVE_INFINITY : stage.from + stage.length;
  return {
    stages,
    length,
    // The knot is seen a little before the spider has finished with it.
    tied: (web) => endOf(stages.find(({ ties }) => ties === web)) - 0.4,
    rolled: (web) => endOf(stages.find(({ rolls }) => rolls === web)),
  };
};

/** How much of a web hangs in its window: how many knots, and how far it has been rolled up, from 0 to 1. */
export interface Hung {
  readonly knots: number;
  readonly rolled: number;
}
export interface Scene extends Readonly<Record<WebName, Hung>> {
  /** Where the spider's spinneret is in the picture, which way it faces, and its size. */
  readonly spot: Point;
  readonly heading: number;
  readonly scale: number;
  /** How far through two steps its legs are, from 0 to 1, and how far they swing, in degrees. */
  readonly stride: number;
  readonly swing: number;
  /** The size of the web it carries, from 0 to 1. */
  readonly carried: number;
  /** Whether it is at its web and in step with the time. */
  readonly inStep: boolean;
  /** Whether a thread runs from the last knot to the spider. */
  readonly spinning: boolean;
}

/** The time as the spider needs it: the last three groups, and the part of the next pulse that has passed. */
export interface WeaveTime {
  /** Pulses since the epoch. */
  readonly pulses: number;
  readonly part: number;
  readonly mega: number;
  readonly kilo: number;
  readonly pulse: number;
}

/** The spider's mind: where it had got to, so that it can go on from there. */
export class Weaver {
  #last: number | null = null;
  /** How far it has spun, in knots. */
  #spun = 0;
  #behind = false;
  #journey: Journey | null = null;
  #setOut = 0;
  #spot: Point = [0, 0];
  #heading = 0;
  #stride = 0;

  /**
   * Moves the spider on to a time. When `alive` is false nothing moves within a pulse, and every web is simply as it
   * should be.
   */
  moveTo(time: WeaveTime, alive: boolean): Scene {
    const { pulses, part, kilo, mega, pulse } = time;
    const now = pulses + part;
    const passed = this.#last === null ? 0 : now - this.#last;
    const sameWeb = this.#last !== null && Math.floor(now / GROUP) === Math.floor(this.#last / GROUP);
    const placed = !alive || this.#last === null || passed < 0;
    const slept = passed > ASLEEP;
    // However long the page slept, the spider has only this frame to walk in.
    const seconds = slept ? 1 / 60 : passed * SECONDS_PER_PULSE;
    this.#last = now;

    if (placed) {
      this.#journey = null;
      this.#behind = false;
    } else if (slept) {
      if (this.#journey !== null || !sameWeb) {
        this.#spun = 0;
      }
      this.#journey = null;
      this.#behind = true;
    } else if (!sameWeb) {
      this.#journey = journeyFor(kilo, mega);
      this.#setOut = pulses - pulse;
    }
    if (this.#journey !== null && now - this.#setOut >= this.#journey.length) {
      this.#journey = null;
      this.#behind = true;
      this.#spun = 0;
    }

    const before = this.#spot;
    const scene =
      this.#journey === null
        ? this.#spin(time, alive ? step(part) : 0, seconds)
        : this.#travel(this.#journey, now - this.#setOut, kilo, mega);
    this.#spot = scene.spot;
    const [x, y] = [scene.spot[0] - before[0], scene.spot[1] - before[1]];
    const moved = Math.hypot(x, y);

    // It faces along the thread it is spinning, or the way it is going.
    let target = this.#journey === null ? knotAngle(this.#spun) + 90 : null;
    if (target === null && moved > 0.05) {
      target = (Math.atan2(x, -y) * 180) / Math.PI;
    }
    if (target !== null) {
      const gap = modulo(target - this.#heading + 180, 360) - 180;
      this.#heading += placed ? gap : gap * (1 - Math.exp(-seconds / 0.09));
    }

    if (scene.inStep) {
      const [here, next] = [knotAt(PULSES, pulse), knotAt(PULSES, pulse + 1)];
      const reach = Math.hypot(next[0] - here[0], next[1] - here[1]);
      return { ...scene, heading: this.#heading, stride: alive ? step(part) : 0, swing: Math.min(24, reach) };
    }
    this.#stride = (this.#stride + moved / (34 * scene.scale)) % 1;
    return { ...scene, heading: this.#heading, stride: this.#stride, swing: moved > 0.05 ? 24 : 0 };
  }

  /** At its web: tying knots in time, or hurrying to catch up. */
  #spin({ kilo, mega, pulse }: WeaveTime, walked: number, seconds: number): Scene {
    const goal = pulse + walked;
    if (this.#behind) {
      this.#spun = Math.min(goal, this.#spun + clamp((goal - this.#spun) * 1.6, 14, 420) * seconds);
      this.#behind = goal - this.#spun > 1e-6;
    }
    if (!this.#behind) {
      this.#spun = goal;
    }
    const knots = Math.floor(this.#spun + 1e-9);
    return {
      pulses: { knots, rolled: 0 },
      kilopulses: { knots: kilo, rolled: 0 },
      megapulses: { knots: mega, rolled: 0 },
      spot: knotIn(PULSES, this.#spun),
      scale: BIG,
      carried: 0,
      inStep: !this.#behind,
      spinning: this.#spun > knots,
      heading: 0,
      stride: 0,
      swing: 0,
    };
  }

  /** Away from its web, carrying a finished one. */
  #travel(journey: Journey, since: number, kilo: number, mega: number): Scene {
    const stage = journey.stages.filter(({ from }) => from <= since).at(-1);
    if (stage === undefined) {
      throw new Error("A journey begins at its first stage.");
    }
    const t = (since - stage.from) / stage.length;
    const rolled = (web: WebName): number => (stage.rolls === web ? smooth(t) : 0);
    /** A web that the spider has yet to reach is a knot short, and a finished one hangs until it is rolled up. */
    const knotsIn = (web: WebName, knots: number): number => {
      if (since < journey.tied(web)) {
        return (knots || GROUP) - 1;
      }
      return knots || (since < journey.rolled(web) ? GROUP : 0);
    };
    this.#spun = 0;
    return {
      pulses: { knots: since < journey.rolled("pulses") ? GROUP : 0, rolled: rolled("pulses") },
      kilopulses: { knots: knotsIn("kilopulses", kilo), rolled: rolled("kilopulses") },
      megapulses: { knots: kilo === 0 ? knotsIn("megapulses", mega) : mega, rolled: rolled("megapulses") },
      spot: stage.path(t),
      scale: stage.scale[0] + (stage.scale[1] - stage.scale[0]) * t,
      carried: stage.carrying ? (stage.ties === undefined ? 1 : 1 - smooth(t * 2)) : 0,
      inStep: false,
      spinning: false,
      heading: 0,
      stride: 0,
      swing: 0,
    };
  }
}
