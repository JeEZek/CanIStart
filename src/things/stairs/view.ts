import { Group } from 'three/webgpu';
import type { Stairs } from './logic.ts';
import { buildHouse, buildStairs } from './parts.ts';
import { DOOR_WALL, HOUSE, spotAt } from './track.ts';

interface StairsView {
  readonly view: Group;
  draw(stairs: Stairs, share: number): void;
}

/** A house with a door that nobody reaches, and the stairs. */
export function createStairsView(): StairsView {
  const house = buildHouse();
  house.position.set(HOUSE.x, 0, HOUSE.z);
  house.rotation.y = DOOR_WALL;
  const body = buildStairs();
  const view = new Group();
  view.add(house, body);

  return {
    view,
    draw(stairs, share) {
      const spot = spotAt(stairs.way - stairs.moved * (1 - share));
      body.position.set(spot.x, 0, spot.z);
      body.rotation.y = spot.turn;
    },
  };
}
