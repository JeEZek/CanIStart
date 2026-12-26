import { Group, Object3D } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createPlate, createSign } from '../../shared/board.ts';
import { createGlass } from '../../shared/glass.ts';
import { repeat } from '../../shared/many.ts';
import { createCheer } from './cheer.ts';
import { ROOF } from './floor.ts';
import { doorAt, type Friend, TOP } from './friend.ts';
import { heightOf, isRepaired, type Stairs } from './logic.ts';
import { createMan } from './man.ts';
import { buildDoor, buildHouse, buildStairs, buildWheel, DOOR_WIDE, WHEEL } from './parts.ts';
import { NOTE, ROOF_SIGN, SIGN, SIGN_SMALL } from './texts.ts';
import { LONG, WIDE } from './touch.ts';
import { DOOR_WALL, HALF, HOUSE, pointFrom, spotAt } from './track.ts';

export const SIGN_AT = { x: 4.3, z: -0.6, turn: -0.2 };
/** It unrolls when he stands up there, so from below nobody can read it. */
const ROOF_SIGN_AT = { x: 0.52, z: -2.05 };
const ROOF_SIGN_SIZE = [1.6, 0.66] as const;
/** In front of the blank wall, where the stairs stood. */
const NOTE_AT = { x: -1.75, y: 1.6, z: 0.15 };
const NOTE_SIZE = 1.4;
const NOTE_WAITS = 0.35;
const DOOR_OPEN = 2.1;
const WHEELS = [-1, 1].flatMap((side) =>
  [0.3, LONG - 0.3].map((out) => ({ x: side * (WIDE / 2 + 0.02), z: out })),
);

interface Scene {
  readonly stairs: Stairs;
  readonly friend: Friend | null;
  readonly isBehindHouse: boolean;
  readonly isBehindStairs: boolean;
  readonly isOnRoof: boolean;
}

interface StairsView {
  readonly view: Group;
  draw(scene: Scene, steps: number, share: number): void;
}

/** They shiver from time to time while nobody has touched them, and shake when he is wedged. */
function shiverOf({ way, wedged }: Stairs, now: number): number {
  if (wedged > 0) return Math.sin(now * 45) * 0.06;
  return way === 0 ? Math.max(0, Math.sin(now * 2.2)) * Math.sin(now * 38) * 0.025 : 0;
}

/** The stairs on their wheels. */
function createRolling() {
  const body = buildStairs();
  const wheels = repeat(buildWheel(), WHEELS.length);
  const glass = createGlass();
  glass.add(body, wheels);
  const place = new Object3D();
  const view = new Group();
  view.add(body, wheels);
  return {
    view,
    draw(stairs: Stairs, isBehind: boolean, now: number, share: number) {
      glass.draw(isBehind);
      const way = stairs.way - stairs.moved * (1 - share);
      const spot = spotAt(way);
      view.position.set(spot.x, heightOf(stairs, share - 1), spot.z);
      view.rotation.y = spot.turn;
      body.rotation.z = stairs.lean + shiverOf(stairs, now);
      WHEELS.forEach(({ x, z }, i) => {
        place.position.set(x, WHEEL, z);
        place.rotation.z = -way / WHEEL;
        place.updateMatrix();
        wheels.setMatrixAt(i, place.matrix);
      });
      wheels.instanceMatrix.needsUpdate = true;
    },
  };
}

/** A house with a door that nobody reaches, the stairs, the man on the roof, the sign and the note. */
export function createStairsView(): StairsView {
  const house = buildHouse();
  house.position.set(HOUSE.x, 0, HOUSE.z);
  house.rotation.y = DOOR_WALL;
  const door = buildDoor();
  const walls = createGlass();
  walls.add(house, door);
  const hinge = pointFrom(HOUSE, DOOR_WALL, DOOR_WIDE / 2, HALF + 0.1);
  door.position.set(hinge.x, TOP, hinge.z);
  const rolling = createRolling();
  const man = createMan();
  const cheer = createCheer();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_SIZE, NOTE_WAITS);
  note.view.position.set(NOTE_AT.x, NOTE_AT.y, NOTE_AT.z);
  const roofSign = createPlate(...ROOF_SIGN_SIZE, ROOF_SIGN);
  roofSign.position.set(ROOF_SIGN_AT.x, ROOF + 0.03, ROOF_SIGN_AT.z);
  roofSign.rotation.x = -Math.PI / 2;
  roofSign.visible = false;
  let unrolled = 0;
  const view = new Group();
  view.add(house, door, rolling.view, man.view, cheer.view, sign, roofSign, note.view);

  return {
    view,
    draw({ stairs, friend, isBehindHouse, isBehindStairs, isOnRoof }, steps, share) {
      const now = (steps + share) * STEP_SECONDS;
      const since = note.draw(isRepaired(stairs), now);
      rolling.draw(stairs, isBehindStairs, now, share);
      man.draw(friend, since, now, isOnRoof);
      cheer.draw(since);
      door.rotation.y = DOOR_WALL + DOOR_OPEN * doorAt(since);
      walls.draw(isBehindHouse);
      unrolled = closer(unrolled, isOnRoof ? 1 : 0);
      roofSign.visible = unrolled > 0.01;
      roofSign.scale.x = unrolled;
      const shock = since > 0 ? Math.sin(since * 30) * Math.exp(-6 * since) * 0.04 : 0;
      house.scale.set(1 - shock, 1 + shock, 1 - shock);
    },
  };
}
