import { Group } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { buildArms, buildMan, ROOF, SHOULDER } from './parts.ts';
import { HOUSE } from './track.ts';

/** He runs from one edge to the other: here are the stairs, there is the door. */
const EDGE = 0.72;
const EDGE_Z = HOUSE.z + EDGE;
const ROUND_SECONDS = 4;
const JUMPS = 7;

/** From -1, above the stairs, to 1, above the door. He stays longer above the door. */
function edgeAt(now: number): number {
  const part = (now % ROUND_SECONDS) / ROUND_SECONDS;
  return smooth(part / 0.12) * 2 - 1 - 2 * smooth((part - 0.65) / 0.12);
}

interface Man {
  readonly view: Group;
  draw(now: number): void;
}

/** The man who waves for help on the roof. */
export function createMan(): Man {
  const arms = buildArms();
  arms.position.y = SHOULDER;
  const view = new Group();
  view.add(buildMan(), arms);

  return {
    view,
    draw(now) {
      const edge = edgeAt(now);
      view.position.set(edge * EDGE, ROOF + Math.abs(Math.sin(now * JUMPS)) * 0.28, EDGE_Z);
      view.rotation.y = edge * 0.6;
      arms.rotation.z = Math.sin(now * 13) * 0.35;
    },
  };
}
