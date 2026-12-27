import type { Vector3 } from 'three/webgpu';
import { arc, closer, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { ROOF } from './floor.ts';
import { DIVE, type Friend, isInside, treadAt, walkedOut } from './friend.ts';
import { DOOR, DOOR_WALL, HALF, HOUSE, pointFrom } from './track.ts';

/** He runs from one edge to the other: here are the stairs, there is the door. Once they roll, he goes along with them. */
const EDGE = 0.72;
const EDGE_Z = HOUSE.z + EDGE;
const ROUND_SECONDS = 4;
/** The middle of the hatch in the roof, as in the model. */
const HATCH = pointFrom(HOUSE, DOOR_WALL, 0.42, -0.92);
/** A leap into the hatch: how high it goes, and how deep he falls until nobody sees him. */
const LEAP = { high: 1, deep: 1.1 };
const JUMPS = { pace: 7, high: 0.28, higher: 0.3 };
/** At the top of a jump he is long, on the ground he is short. */
const STRETCH = 0.08;
/** In the model he holds both arms up. So he waves, and so he holds them in front of him to clap. */
const WAVES = { pace: 13, wide: 0.35 };
const CLAPS = { pace: 22, wide: 0.24, inwards: 0.16, forward: 1.25 };
/** His body and his head go along with his arms a little. */
const SWAYS = { body: 0.1, head: 0.35 };

/** From -1, above the stairs, to 1, above the door. He stays longer above the door. */
function edgeAt(now: number): number {
  const part = (now % ROUND_SECONDS) / ROUND_SECONDS;
  return smooth(part / 0.12) * 2 - 1 - 2 * smooth((part - 0.65) / 0.12);
}

/** From 0, on the ground, to 1, at the top of a jump. */
const jumpAt = (now: number) => Math.abs(Math.sin(now * JUMPS.pace));

/** What he sees from the roof. */
interface Sight {
  /** How far the stairs have rolled. */
  readonly way: number;
  /** From 0 to 1, how much somebody works on them. */
  readonly hope: number;
  /** Somebody has climbed on the roof, and he claps. */
  readonly isAmazed: boolean;
}

interface Man {
  /** Where he is now. */
  readonly at: Vector3;
  draw(friend: Friend | null, since: number, now: number, sight: Sight): void;
}

/** The man who waves for help on the roof, comes out of the door and is happy. */
export function createMan(model: Model): Man {
  const {
    man: body,
    manHead: head,
    manArmL: left,
    manArmR: right,
  } = model.parts(['man', 'manHead', 'manArmL', 'manArmR']);

  let edge = -1;

  function onRoof(since: number, now: number, { way, hope }: Sight): void {
    edge = closer(edge, way === 0 ? edgeAt(now) : Math.max(-1, (way / DOOR) * 2 - 1));
    const part = Math.min(1, Math.max(0, (since - DIVE.from) / (DIVE.to - DIVE.from)));
    const x = edge * EDGE;
    const jumps = jumpAt(now) * (JUMPS.high + JUMPS.higher * hope);
    const high = part > 0 ? LEAP.high * arc(part) - LEAP.deep * part : jumps;
    body.position.set(x + (HATCH.x - x) * part, ROOF + high, EDGE_Z + (HATCH.z - EDGE_Z) * part);
    body.rotation.y = edge * 0.6;
  }

  function onStairs(since: number, now: number): void {
    const out = walkedOut(since);
    const at = pointFrom(HOUSE, DOOR_WALL, 0, HALF + out);
    body.position.set(at.x, treadAt(out) + 0.05 + jumpAt(now * 2) * 0.12, at.z);
    body.rotation.y = DOOR_WALL;
  }

  return {
    at: body.position,
    draw(friend, since, now, sight) {
      if (friend) {
        body.position.set(friend.x, jumpAt(now) * (friend.isHome ? 0.4 : 0.1), friend.z);
        body.rotation.y = friend.turn;
      } else if (since < DIVE.to) onRoof(since, now, sight);
      else onStairs(since, now);
      const claps = sight.isAmazed && friend !== null;
      const wave = Math.sin(now * WAVES.pace) * WAVES.wide;
      const clap = CLAPS.inwards + Math.sin(now * CLAPS.pace) * CLAPS.wide;
      left.rotation.set(claps ? CLAPS.forward : 0, 0, claps ? clap : wave);
      right.rotation.set(claps ? CLAPS.forward : 0, 0, claps ? -clap : wave);
      head.rotation.z = wave * SWAYS.head;
      body.rotation.z = wave * SWAYS.body;
      // While he runs through the house nobody sees him.
      body.scale.setScalar(isInside(since) ? 0 : 1);
      body.scale.y *= 1 + (jumpAt(now) - 0.5) * STRETCH;
    },
  };
}
