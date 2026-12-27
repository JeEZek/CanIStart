import { Group, type InstancedMesh, Object3D } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { createPlate } from '../../shared/board.ts';
import { type Cardboard, FALL_STEPS, LEAP } from './logic.ts';
import { buildFans, buildFlowers, buildRealProfessor, PEDESTAL_HIGH, PILE_HIGH } from './parts.ts';
import { BOOKS, beside, FANS } from './spots.ts';
import { PLEA } from './texts.ts';

const LEAP_HIGH = 1.5;
/** On the pedestal nobody overlooks him any more. */
const GROWS = 0.5;
/** Flowers that already lie before the pedestal: along it and in front of it. */
const LAID = [
  [-1.35, 1.25],
  [-0.95, 1.6],
  [0.95, 1.1],
  [1.25, 1.55],
  [1.65, 1.05],
] as const;
/** Where the flowers stand on the pedestal in the end. The middle belongs to the professor. */
const VASES = [-1.5, -1.15, -0.8, -0.5, 0.5, 0.8, 1.15, 1.5].map((across) => beside(across, 0.3));
const FLOWER = { waits: 0.13, seconds: 0.6, high: 1.5 };
const CHEER = { high: 0.55, low: 0.14, seconds: 2.5 };

interface People {
  readonly view: Group;
  /** `fallen`: for how many steps the famous one has been falling, `cheer`: seconds since the repair. */
  draw(card: Cardboard, fallen: number, cheer: number, now: number): void;
}

/** The real professor with his little sign, the people who admire the wrong one, and their flowers. */
export function createPeople(): People {
  const professor = new Group();
  const plea = createPlate(1.55, 0.5, PLEA);
  plea.position.set(0, 1.5, 0.05);
  professor.add(buildRealProfessor(), plea);
  const fans = buildFans(FANS.length);
  const flowers = buildFlowers(FANS.length + LAID.length);
  const view = new Group();
  view.add(professor, fans, flowers);
  const place = new Object3D();
  place.rotation.order = 'YXZ';

  function drawProfessor(fallen: number, now: number): void {
    const part = Math.min(1, Math.max(0, (fallen - LEAP.from) / LEAP.steps));
    const way = 1 - smooth(part);
    const hop = Math.abs(Math.sin(now * 5)) * (part === 0 ? 0.22 : 0.06);
    const high = PEDESTAL_HIGH + (PILE_HIGH - PEDESTAL_HIGH) * way + LEAP_HIGH * arc(part);
    professor.position.set(BOOKS.x * way, high + hop, BOOKS.z * way);
    professor.scale.setScalar(1 + GROWS * (1 - way));
    professor.rotation.set(0, Math.PI * 2 * (1 - way), Math.sin(now * 5) * 0.1 * way);
  }

  function put(mesh: InstancedMesh, i: number): void {
    place.updateMatrix();
    mesh.setMatrixAt(i, place.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }

  /** They bow, start when the cardboard rocks, look after the real one and cheer when he lands. */
  function drawFan(i: number, card: Cardboard, cheer: number, now: number): void {
    const { x, z } = FANS[i] ?? BOOKS;
    const isFooled = card.cracks === 0;
    const hop = Math.abs(Math.sin(now * 8 + i));
    const joy = Math.max(CHEER.low, CHEER.high * (1 - cheer / CHEER.seconds));
    const high = cheer > 0 ? hop * joy : Math.min(0.4, Math.abs(card.lean) * 1.6);
    const goal = professor.position;
    const turn = card.fallen > 0 ? Math.atan2(goal.x - x, goal.z - z) : Math.atan2(-x, -z);
    place.position.set(x, high, z);
    place.rotation.set(isFooled ? Math.max(0, Math.sin(now * 2 + i * 2)) * 0.45 : 0, turn, 0);
    put(fans, i);
  }

  function drawFlower(i: number, cheer: number, landed: number, now: number): void {
    const fan = FANS[i];
    const [across, before] = LAID[i - FANS.length] ?? [0, 0];
    const home = fan ?? beside(across, before);
    // The first ones are held before the chest, the others lie on the ground.
    const reach = fan ? 1 - 0.42 / Math.hypot(home.x, home.z) : 1;
    const vase = VASES[i] ?? home;
    const part = Math.min(1, Math.max(0, (cheer - i * FLOWER.waits) / FLOWER.seconds));
    const way = smooth(part);
    const shaken = fan ? 0 : 0.35 * arc(Math.min(1, landed));
    const low = fan ? 0.42 : 0;
    place.position.set(
      home.x * reach + (vase.x - home.x * reach) * way,
      low + shaken + (PEDESTAL_HIGH - low) * way + FLOWER.high * arc(part),
      home.z * reach + (vase.z - home.z * reach) * way,
    );
    const lies = fan ? 0 : -0.7 * (1 - way);
    place.rotation.set(lies, 0, Math.sin(now * 3 + i) * 0.12 + Math.PI * 2 * way);
    put(flowers, i);
  }

  return {
    view,
    draw(card, fallen, cheer, now) {
      const landed = Math.max(0, fallen - FALL_STEPS) / 20;
      drawProfessor(fallen, now);
      for (let i = 0; i < FANS.length; i++) drawFan(i, card, cheer, now);
      for (let i = 0; i < FANS.length + LAID.length; i++) drawFlower(i, cheer, landed, now);
    },
  };
}
