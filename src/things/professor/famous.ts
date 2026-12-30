import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Model } from '../../shared/model.ts';
import { createBroom } from './broom.ts';
import { createCord } from './cord.ts';
import { type Cardboard, isRepaired } from './logic.ts';
import { FRONT, PEDESTAL_HIGH } from './places.ts';
import { dress } from './stuff.ts';
import { leanAt, SLAM, YANK } from './wayDown.ts';

/** The board trembles when somebody pulls with more than so much of his strength. */
const TREMBLES = { pace: 45, far: 0.004, after: 0.5 };
/** Half as wide as the board. It tips over its lower corners. */
const HALF = 1.1;
/** The board is stiff. Its top only stays behind by a few centimeters when it gets faster. */
const LAGS = { far: 0.0035, most: 0.035 };
/** After it has hit the ground it shivers. */
const SHIVERS = { far: 0.02, fades: 0.09, pace: 1.15 };
/** From here on the board does not lean against the broom any more. */
const DROPS = -0.13;

/** How far the upper end of the board stays behind. */
function bendOf(from: number, fallen: number): number {
  const since = fallen - SLAM;
  if (since >= 0)
    return SHIVERS.far * Math.exp(-since * SHIVERS.fades) * Math.cos(since * SHIVERS.pace);
  const at = (before: number) => leanAt(from, Math.max(0, fallen - before));
  const haste = (at(0) - 2 * at(1) + at(2)) / STEP_SECONDS ** 2;
  return fallen > 0 ? Math.min(LAGS.most, Math.max(-LAGS.most, haste * LAGS.far)) : 0;
}

/** The board with its rope, and the broom behind it. */
export function createFamous(model: Model) {
  const names = ['stage', 'card', 'head', 'arm', 'crease0', 'crease1'] as const;
  const { stage, card, head, arm, crease0, crease1 } = model.parts(names);
  // The board is stiff, so it never has a crease.
  crease0.scale.setScalar(0);
  crease1.scale.setScalar(0);
  const broom = createBroom(model);
  card.updateMatrix();
  // In the file the board stands a little farther back. The rope is laid down there, so now it is too long and curls.
  const cord = createCord(card);
  card.position.z = FRONT;
  const show = dress(model.view);
  stage.add(cord.view);
  /** For so many steps nobody has leaned against the broom. */
  let dropped = 0;

  /** The board turns about its lower front edge, which lies on the rim of the pedestal like on a hinge. */
  function place({ haul, lean, tilt }: Cardboard, fallen: number, now: number, ahead: number) {
    const effort = haul.tug ? Math.max(0, haul.part - TREMBLES.after) * TREMBLES.far : 0;
    const stands =
      Math.min(0, lean.at + lean.speed * ahead) + Math.sin(now * TREMBLES.pace) * effort;
    const aside = fallen > 0 ? tilt.at * (1 - smooth(fallen / YANK)) : tilt.at + tilt.speed * ahead;
    card.position.y = PEDESTAL_HIGH + Math.abs(aside) * HALF;
    card.rotation.set(fallen > 0 ? -leanAt(lean.at, fallen) : -stands, 0, -aside, 'YXZ');
    card.updateMatrix();
  }

  return {
    step(state: Cardboard) {
      if (dropped > 0 || state.fallen > 0 || state.lean.at < DROPS) dropped++;
      cord.step(state);
    },
    draw(state: Cardboard, fallen: number, now: number, share: number, isClose: boolean) {
      place(state, fallen, now, share * STEP_SECONDS);
      broom.draw(dropped && dropped + share);
      arm.rotation.x = head.rotation.x = bendOf(state.lean.at, fallen);
      // Orange calls everybody who still has to repair him. Later the rope only lies around.
      cord.view.visible = isClose || !isRepaired(state);
      cord.view.castShadow = isClose && !isRepaired(state);
      cord.draw(share, state);
      show(state.burst > 0, fallen > 0);
    },
  };
}
