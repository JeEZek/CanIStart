import type { Object3D } from 'three/webgpu';
import type { Figure } from '../models/figure.ts';

const { PI, abs, exp, max, min, sin } = Math;

/** He hops for a while. Then he only holds his arms up, so that one can read what the parrot says. */
const HOPS = { every: 4.2, seconds: 2.1, pace: PI / 0.35, high: 0.16 };
/** His eyes close for a moment. */
const BLINKS = { every: 3.3, seconds: 0.14, open: 0.08 };
/** So fast his joy comes and goes, per second. */
const CHEERS = 7;
const LONGEST_PAUSE = 0.1;
/** Turned so far, a palm looks to the front. */
const PALM = PI / 2;

const between = (from: number, to: number, share: number) => from + (to - from) * share;

/** One arm and one leg. `of` is 1 on his left and -1 on his right. */
interface Side {
  readonly of: 1 | -1;
  readonly arm: Object3D;
  readonly fore: Object3D;
  readonly hand: Object3D;
  readonly leg: Object3D;
}

/** How high he is in his hops, from 0 to 1. */
const hopAt = (seconds: number): number =>
  seconds % HOPS.every < HOPS.seconds ? abs(sin((seconds % HOPS.every) * HOPS.pace)) : 0;

/** The arm goes out and up, then the forearm goes on from there. Both turn in front of us like a clock. */
function lift({ of, arm, fore, hand }: Side, out: number, further: number, palm: number): void {
  arm.rotation.z = out * of;
  fore.rotation.z = further * of;
  hand.rotation.y = palm * of;
}

/** Moves the joints of the robot. He is made of metal, so nothing in him bends. */
export function createGestures(figure: Figure): (seconds: number, joy: number) => void {
  const { root, body, head, eyes, ...limbs } = figure.bones([
    ...(['root', 'body', 'head', 'eyes', 'armL', 'foreL', 'handL', 'legL'] as const),
    ...(['armR', 'foreR', 'handR', 'legR'] as const),
  ]);
  const { armL, foreL, handL, legL, armR, foreR, handR, legR } = limbs;
  const left: Side = { of: 1, arm: armL, fore: foreL, hand: handL, leg: legL };
  const right: Side = { of: -1, arm: armR, fore: foreR, hand: handR, leg: legR };
  const sides = [left, right];
  const stands = body.position.y;
  let glad = 0;
  let last = 0;

  function moveBody(seconds: number, hop: number): void {
    const sways = sin(seconds * 1.1);
    root.position.y = hop * HOPS.high;
    // His legs are pistons: the body goes up and down on them.
    body.position.y = stands + 0.011 * sin(seconds * 2.3) + 0.03 * hop - 0.018 * glad;
    body.rotation.set(0, 0.1 * sin(seconds * 0.7), 0.035 * sways);
    // Now and then he holds his head aslant, as if he waited for the answer.
    const asks = max(0, sin(seconds * 0.62 + 0.9)) ** 3;
    head.rotation.set(
      0.04 * sin(seconds * 1.7) - 0.1 * glad,
      0.14 * sin(seconds * 0.5) * (1 - asks),
      -0.05 * sways - 0.2 * asks + 0.09 * glad * sin(seconds * 4.5),
    );
    const isBlinking = seconds % BLINKS.every < BLINKS.seconds;
    eyes.scale.set(1 + 0.12 * glad, isBlinking ? BLINKS.open : 1 - 0.3 * glad, 1);
  }

  /** The left hand is up and waves. The right one hangs down until he is glad. */
  function moveArms(seconds: number): void {
    const waves = sin(seconds * 8) * (0.35 + 0.65 * max(0, sin(seconds * 1.3)));
    const cheers = sin(seconds * 9);
    lift(
      left,
      between(1.72 + 0.05 * waves, 2.1 + 0.16 * cheers, glad),
      between(0.72 + 0.32 * waves, 0.5 + 0.16 * cheers, glad),
      PALM,
    );
    lift(
      right,
      between(0.3 + 0.04 * sin(seconds * 2.3), 2.1 - 0.16 * cheers, glad),
      between(-0.12, 0.5 - 0.16 * cheers, glad),
      between(0.3, PALM, glad),
    );
    right.fore.rotation.x = between(-0.45, 0, glad);
  }

  return (seconds, joy) => {
    const passed = min(LONGEST_PAUSE, max(0, seconds - last));
    last = seconds;
    glad += (joy - glad) * (1 - exp(-CHEERS * passed));
    const hop = hopAt(seconds) * glad;
    moveBody(seconds, hop);
    moveArms(seconds);
    // In the air his boots swing apart.
    for (const { leg, of } of sides) leg.rotation.set(0.3 * hop * of, 0, 0.16 * hop * of);
  };
}
