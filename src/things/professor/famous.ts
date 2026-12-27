import { type Object3D, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Model } from '../../shared/model.ts';
import { createFlap } from './flap.ts';
import { type Cardboard, FALL_STEPS } from './logic.ts';

const LYING = Math.PI / 2;
/** Where he lies behind the pedestal in the end. */
const LIES = { x: 0.45, y: 0.26, z: -1.15, turn: -0.12 };
/** The raised hand gives up after the first bump, the head after the second one. */
const BENT = { arm: 2.3, head: 0.62, tilt: 0.16 };
/** How much a loose end swings when the cardboard is pushed. */
const SHAKES = { arm: 1.2, head: 0.8, tape: 2 };
/** After this bump each strip of tape has come off. Then its loose end stands up. */
const TAPES = [
  ['tape1', 1],
  ['tape0', 2],
  ['tape2', 3],
  ['tape3', 3],
] as const;
const LOOSE = -1.1;

/** Seen from the turned pedestal: the height where the broom holds him up, and how it flies away. */
const HELD = { x: 0.55, high: 1.95, behind: 0.19 };
const FLIGHT = { right: 1.7, up: 7.6, back: 0.5, gravity: 15, turn: 7.2, seconds: 1.02 };
const UP = new Vector3(0, 1, 0);

/** The cardboard with everything that hangs on it, and the broom behind it. */
export function createFamous(model: Model) {
  const { card, head, arm, broom, crease0, crease1, ...strips } = model.parts([
    'card',
    'head',
    'arm',
    'broom',
    'tape0',
    'tape1',
    'tape2',
    'tape3',
    'crease0',
    'crease1',
  ]);
  const stands = card.position.clone();
  const foot = broom.position.clone();
  const hand = createFlap();
  const neck = createFlap();
  const tapes = TAPES.map(([name, after]) => ({ strip: strips[name], after, flap: createFlap() }));
  const stick = new Vector3();
  let speed = 0;

  /** Says how far he leans back. */
  function drawCard(state: Cardboard, fallen: number, now: number, share: number): number {
    const part = Math.min(1, fallen / FALL_STEPS);
    const tremble = state.pushed > 1 ? Math.sin(now * 45) * 0.02 : Math.sin(now * 1.6) * 0.025;
    const lean = state.lean + state.speed * share * STEP_SECONDS + tremble;
    const bounce = 0.12 * arc(Math.min(1, Math.max(0, (fallen - FALL_STEPS) / 16)));
    const back = fallen > 0 ? state.lean + (LYING - state.lean) * part ** 2 - bounce : lean;
    const slide = smooth(part);
    card.position.set(
      stands.x + (LIES.x - stands.x) * slide,
      stands.y + (LIES.y - stands.y) * slide ** 2,
      stands.z + (LIES.z - stands.z) * slide,
    );
    card.rotation.set(-back, LIES.turn * slide, 0, 'YXZ');
    return back;
  }

  /** It leans against his back until he falls, then it flies away. */
  function drawBroom(broomstick: Object3D, back: number, fallen: number): void {
    if (fallen === 0) {
      const high = stands.y + HELD.high * Math.cos(back);
      const behind = stands.z - HELD.behind - HELD.high * Math.sin(back);
      stick.set(HELD.x, high, behind).sub(foot);
      broomstick.quaternion.setFromUnitVectors(UP, stick.normalize());
      return;
    }
    const time = Math.min(FLIGHT.seconds, fallen * STEP_SECONDS);
    broomstick.position.set(
      foot.x + FLIGHT.right * time,
      Math.max(0.1, FLIGHT.up * time - (FLIGHT.gravity * time * time) / 2),
      foot.z - FLIGHT.back * time,
    );
    broomstick.rotation.set(0.4, 0, -FLIGHT.turn * time);
  }

  return {
    step(state: Cardboard) {
      const shake = state.speed - speed;
      speed = state.speed;
      hand.step(state.cracks >= 1 ? BENT.arm : 0, shake * SHAKES.arm);
      neck.step(state.cracks >= 2 ? BENT.head : 0, shake * SHAKES.head);
      for (const { after, flap } of tapes)
        flap.step(state.cracks >= after ? LOOSE : 0, shake * SHAKES.tape);
    },
    draw(state: Cardboard, fallen: number, now: number, share: number) {
      const back = drawCard(state, fallen, now, share);
      crease0.scale.setScalar(state.cracks >= 1 ? 1 : 0);
      crease1.scale.setScalar(state.cracks >= 2 ? 1 : 0);
      drawBroom(broom, back, fallen);
      arm.rotation.x = Math.max(0, hand.at(share));
      const bent = neck.at(share);
      head.rotation.set(bent, 0, (bent / BENT.head) * BENT.tilt);
      // A strip that still holds stays where it sticks on the pedestal.
      for (const { strip, after, flap } of tapes)
        strip.rotation.x = state.cracks >= after ? flap.at(share) : back;
    },
  };
}
