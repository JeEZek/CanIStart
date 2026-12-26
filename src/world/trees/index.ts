import { type BufferGeometry, type Camera, LOD, Quaternion, Vector3 } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Circle, Walker } from '../../core/walk.ts';
import { dice } from '../dice.ts';
import { FALL_SECONDS, leanAt } from '../fall.ts';
import { fromRobot, sizeAt } from '../growth.ts';
import { heightAt, type Point } from '../map.ts';
import { FINE, ROUGH, TINY } from './cards.ts';
import { firColour, leafColour } from './colours.ts';
import { type Crowd, createCrowd } from './crowd.ts';
import { buildFir } from './fir.ts';
import { buildLeafTree } from './leafTree.ts';
import { createTreeMaterial } from './material.ts';
import { createSight } from './sight.ts';
import { createPose, pose, type Tree } from './tree.ts';

const UP = new Vector3(0, 1, 0);
/** Trees that are nearer have more cards and a shadow. */
const NEAR = 28;
/** From so high above one sees the shadows of the far trees too. */
const HIGH = 24;
/** So far beside the line from the visitor to the camera a tree still hides him. */
const ASIDE = 1.7;
const WIND = { strength: 0.012, swing: 0.012, haste: 1.1, x: 0.88, z: -0.47 };

export interface Trees {
  readonly view: LOD;
  grow(grown: number): void;
  /** One step: the trees between the camera and the visitor duck, so that he is always seen. */
  clear(eye: Vector3, person: Walker): void;
  /** One step: a new `push` fells all trees away from it, then they stand up again. */
  fall(push: Point | null): void;
}

/** The same kind of tree with many cards, with fewer and with very few. */
interface Kind {
  readonly trees: readonly Tree[];
  readonly near: Crowd;
  readonly far: Crowd;
  readonly tiny: Crowd;
}

export function createTrees(planted: readonly Circle[], isWindy: boolean): Trees {
  const roll = dice(5);
  const plant = ({ x, z }: Circle, isFir: boolean): Tree => ({
    at: new Vector3(x, heightAt(x, z), z),
    turn: new Quaternion().setFromAxisAngle(UP, (roll() - 0.5) * 1.4),
    size: 0.85 + roll() * 0.5,
    wide: 0.88 + roll() * 0.24,
    colour: isFir ? firColour(roll) : leafColour(x, z, roll),
    distance: fromRobot(x, z),
    share: 0,
    lean: 0,
    axis: new Vector3(),
    duck: 0,
    sideX: 0,
    sideZ: 0,
  });
  const isFir = planted.map(() => roll() < 0.6);
  const firs = planted.filter((_, i) => isFir[i]).map((one) => plant(one, true));
  const leafTrees = planted.filter((_, i) => !isFir[i]).map((one) => plant(one, false));
  const all = [...firs, ...leafTrees];

  const material = createTreeMaterial();
  const crowd = (shape: BufferGeometry, most: number) =>
    createCrowd(shape, material, Math.max(1, most));
  const kinds: Kind[] = [
    {
      trees: firs,
      near: crowd(buildFir(FINE), firs.length),
      far: crowd(buildFir(ROUGH), firs.length),
      tiny: crowd(buildFir(TINY), firs.length),
    },
    {
      trees: leafTrees,
      near: crowd(buildLeafTree(FINE), leafTrees.length),
      far: crowd(buildLeafTree(ROUGH), leafTrees.length),
      tiny: crowd(buildLeafTree(TINY), leafTrees.length),
    },
  ];
  // The light does not reach so far, except from high above.
  for (const { far } of kinds) far.mesh.castShadow = false;
  const crowds = kinds.flatMap(({ near, far, tiny }) => [near, far, tiny]);

  const sight = createSight();
  const eye = new Vector3();
  const now = createPose();
  let steps = 0;
  /** Chooses the trees for the next picture and how many cards they get. */
  function choose(camera: Camera): void {
    sight.look(camera);
    eye.setFromMatrixPosition(camera.matrixWorld);
    for (const one of crowds) one.clear();
    const seconds = isWindy ? steps * STEP_SECONDS : 0;
    for (const { trees, near, far, tiny } of kinds)
      for (const tree of trees) {
        if (tree.share === 0) continue;
        const isNear = tree.at.distanceTo(eye) < NEAR;
        if (!sight.sees(tree.at) && !(isNear && sight.seesShadow(tree.at))) continue;
        const wave = Math.sin(seconds * WIND.haste + tree.at.x * 0.35 - tree.at.z * 0.2);
        const wind = isWindy ? WIND.strength + WIND.swing * wave : 0;
        const to = isNear ? near : eye.y < HIGH ? far : tiny;
        to.add(pose(tree, WIND.x * wind, WIND.z * wind, now), tree.colour);
      }
    for (const one of crowds) one.finish();
  }

  const view = new LOD();
  view.add(...crowds.map(({ mesh }) => mesh));
  view.update = choose;
  let before = -1;
  let pushed: Point | null = null;
  let wasPushed = false;
  let fallen = 0;
  return {
    view,
    grow(grown) {
      if (grown === before) return;
      before = grown;
      for (const tree of all) tree.share = sizeAt(grown, tree.distance);
    },
    clear(from, person) {
      steps++;
      const toEyeX = from.x - person.x;
      const toEyeZ = from.z - person.z;
      const long = Math.hypot(toEyeX, toEyeZ) || 1;
      for (const tree of all) {
        const x = tree.at.x - person.x;
        const z = tree.at.z - person.z;
        const part = (x * toEyeX + z * toEyeZ) / long ** 2;
        const aside = (x * toEyeZ - z * toEyeX) / long;
        const isInTheWay = part > -0.14 && part < 1.15 && Math.abs(aside) < ASIDE;
        if (isInTheWay) {
          // It bows away from the visitor, also when he goes over to its other side.
          const side = aside < 0 ? -1 : 1;
          tree.sideX = closer(tree.sideX, (side * toEyeZ) / long);
          tree.sideZ = closer(tree.sideZ, (-side * toEyeX) / long);
        }
        tree.duck = closer(tree.duck, isInTheWay ? 1 : 0);
      }
    },
    fall(push) {
      if (push && !wasPushed) {
        pushed = push;
        fallen = 0;
      }
      wasPushed = push !== null;
      if (!pushed) return;
      const { x, z } = pushed;
      const seconds = fallen++ * STEP_SECONDS;
      for (const tree of all) {
        const away = Math.hypot(tree.at.x - x, tree.at.z - z) || 1;
        tree.axis.set((tree.at.z - z) / away, 0, (x - tree.at.x) / away);
        tree.lean = leanAt(away, seconds);
      }
      if (seconds >= FALL_SECONDS) pushed = null;
    },
  };
}
