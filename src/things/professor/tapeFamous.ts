import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Model } from '../../shared/model.ts';
import { FALL_STEPS, leanAt } from './fall.ts';
import { createFlap } from './flap.ts';
import { TAPES } from './spots.ts';
import { createTape } from './tape.ts';
import { createBroom } from './tapeBroom.ts';
import { type Cardboard, holding } from './tapeLogic.ts';

/** Where he lies behind the pedestal in the end. He leaves it only after this part of his fall. */
const LIES = { x: 0.45, y: 0.26, z: -1.15, turn: -0.12, after: 0.5 };
/** The raised hand gives up after the first strip, the head after the second one. */
const BENT = { arm: 2.3, most: 2.9, head: 0.62, tilt: 0.16 };
/** How much a loose part swings when the cardboard is pulled. */
const SHAKES = { arm: 1.2, head: 0.8 };
/** He is light, so the wind moves him, and he trembles when somebody pulls with all his strength. */
const SWAYS = { pace: 1.6, far: 0.02 };
const TREMBLES = { pace: 45, far: 0.02, after: 0.5 };
/** Half as wide as he is. He tips over his corner. */
const HALF = 1.1;

/** The cardboard with everything that hangs on it, and the broom behind it. */
export function createFamous(model: Model) {
  const { stage, card, head, arm, crease0, crease1 } = model.parts([
    'stage',
    'card',
    'head',
    'arm',
    'crease0',
    'crease1',
  ]);
  const broom = createBroom(model);
  const stands = card.position.clone();
  const hand = createFlap();
  const neck = createFlap();
  const tape = createTape(card);
  stage.add(tape.view);
  let speed = 0;

  /** Says how far he leans back. */
  function drawCard(state: Cardboard, fallen: number, now: number, share: number): number {
    const { lean, tilt, turn, pull } = state;
    const part = Math.min(1, fallen / FALL_STEPS);
    const ahead = fallen > 0 ? 0 : share * STEP_SECONDS;
    const effort = Math.max(0, pull - TREMBLES.after) * TREMBLES.far;
    const moves = Math.sin(now * SWAYS.pace) * SWAYS.far + Math.sin(now * TREMBLES.pace) * effort;
    const bounce = 0.12 * arc(Math.min(1, Math.max(0, (fallen - FALL_STEPS) / 16)));
    const back =
      fallen > 0 ? leanAt(lean.at, fallen) - bounce : lean.at + lean.speed * ahead + moves;
    const slide = smooth((part - LIES.after) / (1 - LIES.after));
    const stays = 1 - smooth(part * 2);
    const aside = (tilt.at + tilt.speed * ahead) * stays;
    const turned = (turn.at + turn.speed * ahead) * stays;
    card.position.set(
      stands.x + (LIES.x - stands.x) * slide,
      stands.y + (LIES.y - stands.y) * slide ** 2 + Math.abs(aside) * HALF,
      stands.z + (LIES.z - stands.z) * slide,
    );
    card.rotation.set(-back, turned + LIES.turn * slide, -aside, 'YXZ');
    card.updateMatrix();
    return back;
  }

  return {
    step(state: Cardboard) {
      const shake = state.lean.speed - speed;
      speed = state.lean.speed;
      const gone = TAPES.length - holding(state);
      hand.step(gone >= 1 ? BENT.arm : 0, shake * SHAKES.arm);
      neck.step(gone >= 2 ? BENT.head : 0, shake * SHAKES.head);
      tape.step(state);
    },
    draw(state: Cardboard, fallen: number, now: number, share: number) {
      const gone = TAPES.length - holding(state);
      crease0.scale.setScalar(gone >= 1 ? 1 : 0);
      crease1.scale.setScalar(gone >= 2 ? 1 : 0);
      broom.draw(drawCard(state, fallen, now, share), fallen);
      arm.rotation.x = Math.min(BENT.most, hand.at(share));
      const bent = neck.at(share);
      head.rotation.set(bent, 0, (bent / BENT.head) * BENT.tilt);
      tape.draw(share);
    },
  };
}
