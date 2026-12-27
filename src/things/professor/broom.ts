import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Model } from '../../shared/model.ts';

/** Where its end touches the back of the cardboard, told from the pedestal and from his lower edge. */
const HELD = { x: 0.55, high: 1.95, behind: 0.19 };
/** Kicked away it turns over in the air and lands flat on the belly of the one whom it has held. */
const LANDS = new Vector3(-1.15, 0.38, -2.75);
const FLIGHT = { seconds: 1.02, high: 2, spins: Math.PI * 1.5, rolls: Math.PI / 2 };
const HOP = { seconds: 0.24, high: 0.14 };
/** So many steps after the last strip has come off he swings back against it and kicks it away. */
const KICKED = 20;
const UP = new Vector3(0, 1, 0);
const UPRIGHT = new Quaternion();

/** The broom behind him. In the file it stands upright on its bristles. */
export function createBroom(model: Model) {
  const { card, broom } = model.parts(['card', 'broom']);
  const stands = card.position.clone();
  const foot = broom.position.clone();
  const stick = new Vector3();
  const leans = new Quaternion();
  const rest = new Quaternion();
  const turn = new Euler(0, 0, 0, 'ZYX');
  return {
    /** It leans against his back until he falls on it. `back`: how far he leans back himself. */
    draw(back: number, fallen: number) {
      if (fallen < KICKED) {
        const high = stands.y + HELD.high * Math.cos(back);
        const behind = stands.z - HELD.behind - HELD.high * Math.sin(back);
        stick.set(HELD.x, high, behind).sub(foot).normalize();
        broom.quaternion.copy(leans.setFromUnitVectors(UP, stick));
        return;
      }
      const time = (fallen - KICKED) * STEP_SECONDS;
      const part = Math.min(1, time / FLIGHT.seconds);
      const hop = Math.min(1, Math.max(0, (time - FLIGHT.seconds) / HOP.seconds));
      broom.position.lerpVectors(foot, LANDS, part);
      broom.position.y += FLIGHT.high * arc(part) + HOP.high * arc(hop);
      turn.set(0, FLIGHT.rolls * part, FLIGHT.spins * part);
      broom.quaternion.setFromEuler(turn).multiply(rest.slerpQuaternions(leans, UPRIGHT, part));
    },
  };
}
