import { type BufferGeometry, type Camera, LOD, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Circle, Walker } from '../../core/walk.ts';
import { dice } from '../dice.ts';
import { FALL_SECONDS, leanAt } from '../fall.ts';
import { fromRobot, sizeAt } from '../growth.ts';
import { heightAt, type Point } from '../map.ts';
import type { Detail } from './cards.ts';
import { firColour, leafColour } from './colours.ts';
import { createCrowd } from './crowd.ts';
import { buildFir } from './fir.ts';
import { buildLeafTree } from './leafTree.ts';
import { createTreeMaterial } from './material.ts';
import { createSight } from './sight.ts';
import { pose, type Tree } from './tree.ts';

const UP = new Vector3(0, 1, 0);
const DETAIL: Detail = { cards: 36, core: { size: 0.78, light: 0.9 } };
/** A tree in the way of the camera sinks to this part of its height. */
const LOW = 0.12;
const WIDTH = 1.7;

export interface Trees {
  readonly view: LOD;
  grow(grown: number): void;
  /** One step: lowers the trees between the camera and the visitor, so that he is always seen. */
  clear(eye: Vector3, person: Walker): void;
  /** One step: a new `push` fells all trees away from it, then they stand up again. */
  fall(push: Point | null): void;
}

export function createTrees(planted: readonly Circle[]): Trees {
  const roll = dice(5);
  const plant = ({ x, z }: Circle, isFir: boolean): Tree => ({
    at: new Vector3(x, heightAt(x, z), z),
    turn: new Quaternion().setFromAxisAngle(UP, (roll() - 0.5) * 1.4),
    size: 0.85 + roll() * 0.5,
    wide: 0.88 + roll() * 0.24,
    colour: isFir ? firColour(roll) : leafColour(x, z, roll),
    distance: fromRobot(x, z),
    share: 0,
    height: 1,
    lean: 0,
    axis: new Vector3(),
  });
  const isFir = planted.map(() => roll() < 0.6);
  const firs = planted.filter((_, i) => isFir[i]).map((one) => plant(one, true));
  const leafTrees = planted.filter((_, i) => !isFir[i]).map((one) => plant(one, false));
  const all = [...firs, ...leafTrees];

  const material = createTreeMaterial();
  const kindOf = (trees: readonly Tree[], shape: BufferGeometry) => ({
    trees,
    crowd: createCrowd(shape, material, Math.max(1, trees.length)),
  });
  const kinds = [kindOf(firs, buildFir(DETAIL)), kindOf(leafTrees, buildLeafTree(DETAIL))];

  const sight = createSight();
  const place = new Matrix4();
  /** Chooses the trees for the next picture. */
  function choose(camera: Camera): void {
    sight.look(camera);
    for (const { trees, crowd } of kinds) {
      crowd.clear();
      for (const tree of trees) {
        if (tree.share === 0) continue;
        if (!sight.sees(tree.at) && !sight.seesShadow(tree.at)) continue;
        crowd.add(pose(tree, place), tree.colour);
      }
      crowd.finish();
    }
  }

  const view = new LOD();
  view.add(...kinds.map(({ crowd }) => crowd.mesh));
  view.update = choose;
  let before = -1;
  let pushed: Point | null = null;
  let wasPushed = false;
  let steps = 0;
  return {
    view,
    grow(grown) {
      if (grown === before) return;
      before = grown;
      for (const tree of all) tree.share = sizeAt(grown, tree.distance);
    },
    clear(eye, person) {
      const toEyeX = eye.x - person.x;
      const toEyeZ = eye.z - person.z;
      const long = Math.hypot(toEyeX, toEyeZ) || 1;
      for (const tree of all) {
        const x = tree.at.x - person.x;
        const z = tree.at.z - person.z;
        const part = (x * toEyeX + z * toEyeZ) / long ** 2;
        const aside = Math.abs(x * toEyeZ - z * toEyeX) / long;
        const isInTheWay = part > -0.14 && part < 1.15 && aside < WIDTH;
        tree.height = closer(tree.height, isInTheWay ? LOW : 1);
      }
    },
    fall(push) {
      if (push && !wasPushed) {
        pushed = push;
        steps = 0;
      }
      wasPushed = push !== null;
      if (!pushed) return;
      const { x, z } = pushed;
      const seconds = steps++ * STEP_SECONDS;
      for (const tree of all) {
        const away = Math.hypot(tree.at.x - x, tree.at.z - z) || 1;
        tree.axis.set((tree.at.z - z) / away, 0, (x - tree.at.x) / away);
        tree.lean = leanAt(away, seconds);
      }
      if (seconds >= FALL_SECONDS) pushed = null;
    },
  };
}
