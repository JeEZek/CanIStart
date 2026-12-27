import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Model } from '../../shared/model.ts';
import { createBroom } from './broom.ts';
import { createFlap } from './flap.ts';
import { type Cardboard, FALL_STEPS } from './logic.ts';

const LYING = Math.PI / 2;
/** Where he lies behind the pedestal in the end. */
const LIES = { x: 0.45, y: 0.26, z: -1.15, turn: -0.12 };
/** The raised hand gives up after the first bump, the head after the second one. */
const BENT = { arm: 2.3, most: 2.9, head: 0.62, tilt: 0.16 };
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

/** The cardboard with everything that hangs on it, and the broom behind it. */
export function createFamous(model: Model) {
  const { card, head, arm, crease0, crease1 } = model.parts([
    'card',
    'head',
    'arm',
    'crease0',
    'crease1',
  ]);
  const strips = model.parts(['tape0', 'tape1', 'tape2', 'tape3']);
  const broom = createBroom(model);
  const stands = card.position.clone();
  const hand = createFlap();
  const neck = createFlap();
  const tapes = TAPES.map(([name, after]) => ({ strip: strips[name], after, flap: createFlap() }));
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
      broom.draw(back, fallen);
      arm.rotation.x = Math.min(BENT.most, hand.at(share));
      const bent = neck.at(share);
      head.rotation.set(bent, 0, (bent / BENT.head) * BENT.tilt);
      // A strip that still holds stays where it sticks on the pedestal.
      for (const { strip, after, flap } of tapes)
        strip.rotation.x = state.cracks >= after ? flap.at(share) : back;
    },
  };
}
