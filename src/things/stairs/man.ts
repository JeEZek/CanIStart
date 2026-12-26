import type { Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { ROOF } from './floor.ts';
import { DIVE, type Friend, isInside, treadAt, walkedOut } from './friend.ts';
import { DOOR_WALL, HALF, HOUSE, pointFrom } from './track.ts';

/** He runs from one edge to the other: here are the stairs, there is the door. */
const EDGE = 0.72;
const EDGE_Z = HOUSE.z + EDGE;
const ROUND_SECONDS = 4;
/** The hatch in the roof, seen from the middle of the house. */
const HATCH = pointFrom(HOUSE, DOOR_WALL, 0.42, -0.92);
const LEAP = 1;
const JUMPS = 7;
/** In the model he holds both arms up. So he waves, and so he holds them in front of him to clap. */
const WAVES = { pace: 13, wide: 0.35 };
const CLAPS = { pace: 22, wide: 0.24, in: 0.16, forward: 1.25 };

/** From -1, above the stairs, to 1, above the door. He stays longer above the door. */
function edgeAt(now: number): number {
  const part = (now % ROUND_SECONDS) / ROUND_SECONDS;
  return smooth(part / 0.12) * 2 - 1 - 2 * smooth((part - 0.65) / 0.12);
}

interface Man {
  /** Where he is now. */
  readonly at: Vector3;
  /** `isAmazed`: somebody has climbed on the roof, and he claps. */
  draw(friend: Friend | null, since: number, now: number, isAmazed: boolean): void;
}

/** The man who waves for help on the roof, comes out of the door and is happy. */
export function createMan(model: Model): Man {
  const {
    man: view,
    manHead: head,
    manArmL: left,
    manArmR: right,
  } = model.parts(['man', 'manHead', 'manArmL', 'manArmR']);
  const jump = (now: number, high: number) => Math.abs(Math.sin(now * JUMPS)) * high;

  function onRoof(since: number, now: number): void {
    const edge = edgeAt(now);
    const part = Math.min(1, Math.max(0, (since - DIVE.from) / (DIVE.to - DIVE.from)));
    const x = edge * EDGE;
    const high = part > 0 ? LEAP * arc(part) - part * 1.1 : jump(now, 0.28);
    view.position.set(x + (HATCH.x - x) * part, ROOF + high, EDGE_Z + (HATCH.z - EDGE_Z) * part);
    view.rotation.y = edge * 0.6;
  }

  function onStairs(since: number, now: number): void {
    const out = walkedOut(since);
    const at = pointFrom(HOUSE, DOOR_WALL, 0, HALF + out);
    view.position.set(at.x, treadAt(out) + 0.05 + jump(now * 2, 0.12), at.z);
    view.rotation.y = DOOR_WALL;
  }

  return {
    at: view.position,
    draw(friend, since, now, isAmazed) {
      view.scale.setScalar(isInside(since) ? 0 : 1);
      if (friend) {
        view.position.set(friend.x, jump(now, friend.isHome ? 0.4 : 0.1), friend.z);
        view.rotation.y = friend.turn;
      } else if (since < DIVE.to) onRoof(since, now);
      else onStairs(since, now);
      const claps = isAmazed && friend !== null;
      const wave = Math.sin(now * WAVES.pace) * WAVES.wide;
      const clap = CLAPS.in + Math.sin(now * CLAPS.pace) * CLAPS.wide;
      left.rotation.set(claps ? CLAPS.forward : 0, 0, claps ? clap : wave);
      right.rotation.set(claps ? CLAPS.forward : 0, 0, claps ? -clap : wave);
      head.rotation.z = wave * 0.3;
    },
  };
}
