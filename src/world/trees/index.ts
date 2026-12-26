import {
  type Camera,
  Group,
  Quaternion,
  type Texture,
  Vector3,
  type WebGPURenderer,
} from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Circle, Walker } from '../../core/walk.ts';
import { dice } from '../dice.ts';
import { FALL_SECONDS, leanAt } from '../fall.ts';
import { fromRobot, sizeAt } from '../growth.ts';
import { heightAt, type Point } from '../map.ts';
import { photograph, TURNS } from './album.ts';
import { FINE, ROUGH } from './cards.ts';
import { firColour, leafColour } from './colours.ts';
import { type Crowd, createCrowd, createFlatCrowd } from './crowd.ts';
import { buildFir } from './fir.ts';
import { createFlatMaterial, cutOut } from './flat.ts';
import { buildLeafTree } from './leafTree.ts';
import { createCardMaterials } from './material.ts';
import { createSight } from './sight.ts';
import { createPose, duck, pose, type Tree } from './tree.ts';

const UP = new Vector3(0, 1, 0);
/** Trees that are nearer have more cards and a shadow. */
const NEAR = 28;
/** From so high above all trees are small and flat, and one sees the shadows of all of them. */
const HIGH = 24;
/** The wind comes with the sun, from the left and from the front. */
const WIND = { strength: 0.012, swing: 0.012, haste: 1.1, x: 0.88, z: -0.47 };

export interface Trees {
  readonly view: Group;
  grow(grown: number): void;
  /** One step: the trees between the camera and the visitor duck, so that he is always seen. */
  clear(eye: Vector3, person: Walker): void;
  /** One step: a new `push` fells all trees away from it, then they stand up again. */
  fall(push: Point | null): void;
  /** Chooses the trees for the next picture of this camera. */
  draw(camera: Camera): void;
}

/** The same kind of tree with many cards, with fewer and as a flat piece. */
interface Kind {
  readonly trees: readonly Tree[];
  readonly near: Crowd;
  readonly far: Crowd;
  readonly flat: Crowd;
}

/** The forest. `isWindy` lets the trees sway a little. `renderer` takes pictures of them for the flat ones. */
export function createTrees(
  planted: readonly Circle[],
  isWindy: boolean,
  renderer: WebGPURenderer,
): Trees {
  const roll = dice(5);
  const plant = ({ x, z }: Circle, isFir: boolean): Tree => {
    const turn = Math.floor(roll() * TURNS.length);
    return {
      at: new Vector3(x, heightAt(x, z), z),
      turn,
      turned: new Quaternion().setFromAxisAngle(UP, TURNS[turn] ?? 0),
      size: 0.85 + roll() * 0.5,
      wide: 0.88 + roll() * 0.24,
      colour: isFir ? firColour(roll) : leafColour(x, z, roll),
      distance: fromRobot(x, z),
      share: 0,
      lean: 0,
      axis: new Vector3(),
      duck: 0,
    };
  };
  const isFir = planted.map(() => roll() < 0.6);
  // The first trees hide the others. The camera never turns around, so the order stays the same.
  const fromTheFront = (one: Tree, other: Tree) => other.at.z - one.at.z;
  const plantAll = (areFirs: boolean) =>
    planted
      .filter((_, i) => isFir[i] === areFirs)
      .map((one) => plant(one, areFirs))
      .sort(fromTheFront);
  const firs = plantAll(true);
  const leafTrees = plantAll(false);
  const all = [...firs, ...leafTrees];

  const shapes = [buildFir(FINE), buildLeafTree(FINE)];
  const materials = createCardMaterials();
  const album: Texture = photograph(renderer, shapes, materials.picture);
  const flat = createFlatMaterial(album);
  const kinds = shapes.map((shape, row): Kind => {
    const trees = row === 0 ? firs : leafTrees;
    const most = Math.max(1, trees.length);
    const rough = row === 0 ? buildFir(ROUGH) : buildLeafTree(ROUGH);
    return {
      trees,
      near: createCrowd(shape, materials.near, most),
      far: createCrowd(rough, materials.near, most),
      flat: createFlatCrowd(cutOut(row, shapes.length), flat, most),
    };
  });
  // The light does not reach so far, except from high above.
  for (const { far } of kinds) far.mesh.castShadow = false;
  const crowds = kinds.flatMap((kind) => [kind.near, kind.far, kind.flat]);
  const view = new Group();
  view.add(...crowds.map(({ mesh }) => mesh));

  const sight = createSight();
  const eye = new Vector3();
  const now = createPose();
  let steps = 0;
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
      for (const tree of all) duck(tree, from, person);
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
    draw(camera) {
      camera.updateMatrixWorld();
      sight.look(camera);
      eye.setFromMatrixPosition(camera.matrixWorld);
      const seconds = isWindy ? steps * STEP_SECONDS : 0;
      for (const one of crowds) one.clear();
      for (const { trees, near, far, flat } of kinds)
        for (const tree of trees) {
          if (tree.share === 0) continue;
          const isNear = tree.at.distanceTo(eye) < NEAR;
          if (!sight.sees(tree.at, tree.lean) && !(isNear && sight.seesShadow(tree.at))) continue;
          const wave = Math.sin(seconds * WIND.haste + tree.at.x * 0.35 - tree.at.z * 0.2);
          const wind = isWindy ? WIND.strength + WIND.swing * wave : 0;
          const to = isNear ? near : eye.y < HIGH ? far : flat;
          to.add(pose(tree, WIND.x * wind, WIND.z * wind, now), tree.colour, tree.turn);
        }
      for (const one of crowds) one.finish();
    },
  };
}
