import { Group, type Mesh, Object3D } from 'three/webgpu';
import type { Circle } from '../core/walk.ts';
import { buildBlocks } from '../shared/blocks.ts';
import { DARK_GREY, GREY, LIGHT_GREY, RED } from '../shared/colours.ts';
import { repeat } from '../shared/many.ts';
import { fromRobot, sizeAt } from './growth.ts';
import { HILL, HOUSES, heightAt, type Spot } from './map.ts';
import { createTrees, type Trees } from './trees/index.ts';

function createHouse(): Mesh {
  return buildBlocks([
    { size: [2.6, 1.9, 2.2], at: [0, -0.2, 0], colour: LIGHT_GREY },
    { size: [1.84, 1.84, 2.1], at: [0, 0.78, 0], colour: LIGHT_GREY, turn: [0, 0, Math.PI / 4] },
    { size: [2.15, 0.14, 2.7], at: [-0.74, 2.22, 0], colour: GREY, turn: [0, 0, Math.PI / 4] },
    { size: [2.15, 0.14, 2.7], at: [0.74, 2.22, 0], colour: GREY, turn: [0, 0, -Math.PI / 4] },
    { size: [0.6, 1.1, 0.1], at: [-0.5, 0, 1.12], colour: DARK_GREY },
    { size: [0.6, 0.55, 0.1], at: [0.55, 0.7, 1.12], colour: DARK_GREY },
  ]);
}

function createTower(): Mesh {
  return buildBlocks([
    { size: [1.7, 1.8, 1.7], at: [0, -0.3, 0], colour: LIGHT_GREY },
    { size: [1.45, 1.6, 1.45], at: [0, 1.5, 0], colour: RED },
    { size: [1.25, 1.6, 1.25], at: [0, 3.1, 0], colour: LIGHT_GREY },
    { size: [1.6, 0.2, 1.6], at: [0, 4.7, 0], colour: DARK_GREY },
    { size: [0.9, 0.9, 0.9], at: [0, 4.9, 0], colour: LIGHT_GREY },
    { size: [1.2, 0.35, 1.2], at: [0, 5.8, 0], colour: RED },
  ]);
}

type Scenery = Omit<Trees, 'view'> & { readonly view: Group };

/** Everything on the land that only stands there: houses, the tower and the forest. */
export function createScenery(plantedTrees: readonly Circle[]): Scenery {
  // In a test there is no window that could be asked.
  const wantsLessMotion =
    'matchMedia' in globalThis && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trees = createTrees(plantedTrees, !wantsLessMotion);
  const kindOf = (spots: readonly Spot[], one: Mesh) => ({
    spots,
    mesh: repeat(one, spots.length),
  });
  const buildings = [
    kindOf(HOUSES, createHouse()),
    kindOf([{ ...HILL, turn: 0.3 }], createTower()),
  ];
  const view = new Group();
  view.add(trees.view, ...buildings.map(({ mesh }) => mesh));

  const place = new Object3D();
  let before = -1;
  return {
    view,
    grow(grown) {
      if (grown === before) return;
      before = grown;
      trees.grow(grown);
      for (const { spots, mesh } of buildings) {
        spots.forEach(({ x, z, turn }, i) => {
          place.position.set(x, heightAt(x, z), z);
          place.rotation.y = turn;
          place.scale.setScalar(sizeAt(grown, fromRobot(x, z)));
          place.updateMatrix();
          mesh.setMatrixAt(i, place.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    clear: trees.clear,
    fall: trees.fall,
  };
}
