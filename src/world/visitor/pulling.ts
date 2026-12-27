import type { Grasp } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import type { Pose } from './pose.ts';
import { towards } from './towards.ts';

/** So fast he changes from one to the other, per second. */
const HASTE = { looks: 7 };
/** Where his shoulders are. */
const SHOULDERS = 0.56;
/** So far he turns his head, and so far behind him his arms do not reach any more. */
const NECK = 1.1;
const REACHES = 1.4;

/** Adds what he does with something orange: he looks at it and stretches his arms towards it. */
export function createPulling() {
  let looks = 0;
  let turn = 0;
  let rise = 0;

  function look(pose: Pose): void {
    if (looks < 0.01) return;
    const arm = Math.PI / 2 + rise;
    for (const side of [pose.left, pose.right]) {
      side.arm += (arm - side.arm) * looks;
      side.out += (0.05 - side.out) * looks;
      side.elbow += (0.15 - side.elbow) * looks;
      side.fingers += (0.1 - side.fingers) * looks;
    }
    pose.chest.turn += turn * 0.5 * looks;
    pose.head.turn += (turn * 0.5 - pose.head.turn) * looks;
    pose.head.lean += (-rise * 0.8 - pose.head.lean) * looks;
  }

  return (pose: Pose, { x, y, z, turn: his }: Walker, { goal }: Grasp, passed: number): void => {
    if (goal) {
      const way = Math.atan2(goal.x - x, goal.z - z) - his;
      const seen = Math.atan2(Math.sin(way), Math.cos(way));
      turn = towards(turn, Math.min(NECK, Math.max(-NECK, seen)), HASTE.looks, passed);
      const flat = Math.max(0.3, Math.hypot(goal.x - x, goal.z - z));
      rise = towards(rise, Math.atan2(goal.y - y - SHOULDERS, flat), HASTE.looks, passed);
      looks = towards(looks, Math.abs(seen) < REACHES ? 1 : 0, HASTE.looks, passed);
    } else looks = towards(looks, 0, HASTE.looks, passed);
    look(pose);
  };
}
