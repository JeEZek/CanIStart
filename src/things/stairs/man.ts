import { Group } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { ROOF } from './floor.ts';
import { DIVE, type Friend, isInside, treadAt, walkedOut } from './friend.ts';
import { buildArms, buildMan, HATCH, SHOULDER } from './parts.ts';
import { DOOR_WALL, HALF, HOUSE, pointFrom } from './track.ts';

/** He runs from one edge to the other: here are the stairs, there is the door. */
const EDGE = 0.72;
const EDGE_Z = HOUSE.z + EDGE;
const ROUND_SECONDS = 4;
const HOLE = pointFrom(HOUSE, DOOR_WALL, HATCH.aside, HATCH.out);
const LEAP = 1;
const JUMPS = 7;
const CLAPS = 22;

/** From -1, above the stairs, to 1, above the door. He stays longer above the door. */
function edgeAt(now: number): number {
  const part = (now % ROUND_SECONDS) / ROUND_SECONDS;
  return smooth(part / 0.12) * 2 - 1 - 2 * smooth((part - 0.65) / 0.12);
}

interface Man {
  readonly view: Group;
  /** `isAmazed`: somebody has climbed on the roof, and he claps. */
  draw(friend: Friend | null, since: number, now: number, isAmazed: boolean): void;
}

/** The man who waves for help on the roof, comes out of the door and is happy. */
export function createMan(): Man {
  const arms = buildArms();
  arms.position.y = SHOULDER;
  const view = new Group();
  view.add(buildMan(), arms);
  const jump = (now: number, high: number) => Math.abs(Math.sin(now * JUMPS)) * high;

  function onRoof(since: number, now: number): void {
    const edge = edgeAt(now);
    const part = Math.min(1, Math.max(0, (since - DIVE.from) / (DIVE.to - DIVE.from)));
    const x = edge * EDGE;
    const high = part > 0 ? LEAP * arc(part) - part * 0.9 : jump(now, 0.28);
    view.position.set(x + (HOLE.x - x) * part, ROOF + high, EDGE_Z + (HOLE.z - EDGE_Z) * part);
    view.rotation.y = edge * 0.6;
  }

  function onStairs(since: number, now: number): void {
    const out = walkedOut(since);
    const at = pointFrom(HOUSE, DOOR_WALL, 0, HALF + out);
    view.position.set(at.x, treadAt(out) + 0.05 + jump(now * 2, 0.12), at.z);
    view.rotation.y = DOOR_WALL;
  }

  return {
    view,
    draw(friend, since, now, isAmazed) {
      view.visible = !isInside(since);
      if (friend) {
        view.position.set(friend.x, jump(now, friend.isHome ? 0.4 : 0.1), friend.z);
        view.rotation.y = friend.turn;
      } else if (since < DIVE.to) onRoof(since, now);
      else onStairs(since, now);
      const claps = isAmazed && friend !== null;
      arms.rotation.z = claps ? 0 : Math.sin(now * 13) * 0.35;
      arms.scale.x = claps ? 0.6 + Math.sin(now * CLAPS) * 0.4 : 1;
      arms.position.y = claps ? SHOULDER + 0.12 : SHOULDER;
    },
  };
}
