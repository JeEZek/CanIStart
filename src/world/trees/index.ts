import { type InstancedMesh, Matrix4, type Mesh, Quaternion, Vector3 } from 'three/webgpu';
import { closer } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Circle, Walker } from '../../core/walk.ts';
import { repeat } from '../../shared/many.ts';
import { dice } from '../dice.ts';
import { FALL_SECONDS, leanAt } from '../fall.ts';
import { fromRobot, sizeAt } from '../growth.ts';
import { heightAt, type Point } from '../map.ts';
import { createFir, createLeafTree } from './shapes.ts';
import { pose, type Tree } from './tree.ts';

const UP = new Vector3(0, 1, 0);
/** A tree in the way of the camera sinks to this part of its height. */
const LOW = 0.12;
const WIDTH = 1.7;

export interface Trees {
  readonly meshes: readonly InstancedMesh[];
  grow(grown: number): void;
  /** One step: lowers the trees between the camera and the visitor, so that he is always seen. */
  clear(eye: Vector3, person: Walker): void;
  /** One step: a new `push` fells all trees away from it, then they stand up again. */
  fall(push: Point | null): void;
}

export function createTrees(planted: readonly Circle[]): Trees {
  const roll = dice(5);
  const plant = ({ x, z }: Circle): Tree => ({
    at: new Vector3(x, heightAt(x, z), z),
    turn: new Quaternion().setFromAxisAngle(UP, roll() * 6),
    size: 0.85 + roll() * 0.5,
    distance: fromRobot(x, z),
    share: 0,
    height: 1,
    lean: 0,
    axis: new Vector3(),
  });
  const isFir = planted.map(() => roll() < 0.6);
  const firs = planted.filter((_, i) => isFir[i]).map(plant);
  const leafTrees = planted.filter((_, i) => !isFir[i]).map(plant);
  const kindOf = (trees: readonly Tree[], one: Mesh) => ({
    trees,
    mesh: repeat(one, trees.length),
  });
  const kinds = [kindOf(firs, createFir()), kindOf(leafTrees, createLeafTree())];

  const place = new Matrix4();
  const show = (mesh: InstancedMesh, i: number, tree: Tree) => {
    mesh.setMatrixAt(i, pose(tree, place));
    mesh.instanceMatrix.needsUpdate = true;
  };
  let before = -1;
  let pushed: Point | null = null;
  let wasPushed = false;
  let steps = 0;
  return {
    meshes: kinds.map(({ mesh }) => mesh),
    grow(grown) {
      if (grown === before) return;
      before = grown;
      for (const { trees, mesh } of kinds)
        trees.forEach((tree, i) => {
          tree.share = sizeAt(grown, tree.distance);
          show(mesh, i, tree);
        });
    },
    clear(eye, person) {
      const toEyeX = eye.x - person.x;
      const toEyeZ = eye.z - person.z;
      const long = Math.hypot(toEyeX, toEyeZ) || 1;
      for (const { trees, mesh } of kinds)
        trees.forEach((tree, i) => {
          const x = tree.at.x - person.x;
          const z = tree.at.z - person.z;
          const part = (x * toEyeX + z * toEyeZ) / long ** 2;
          const aside = Math.abs(x * toEyeZ - z * toEyeX) / long;
          const isInTheWay = part > -0.14 && part < 1.15 && aside < WIDTH;
          const height = closer(tree.height, isInTheWay ? LOW : 1);
          if (Math.abs(height - tree.height) < 0.002) return;
          tree.height = height;
          show(mesh, i, tree);
        });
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
      for (const { trees, mesh } of kinds)
        trees.forEach((tree, i) => {
          const away = Math.hypot(tree.at.x - x, tree.at.z - z) || 1;
          tree.axis.set((tree.at.z - z) / away, 0, (x - tree.at.x) / away);
          tree.lean = leanAt(away, seconds);
          show(mesh, i, tree);
        });
      if (seconds >= FALL_SECONDS) pushed = null;
    },
  };
}
