import { type BufferGeometry, Group, Object3D } from 'three/webgpu';
import type { Circle } from '../core/walk.ts';
import { buildHouse } from './buildings/house.ts';
import { buildLighthouse } from './buildings/lighthouse.ts';
import { type Coat, createRow } from './buildings/paint.ts';
import { fromRobot, sizeAt } from './growth.ts';
import { HILL, HOUSES, heightAt, type Spot } from './map.ts';
import { createTrees, type Trees } from './trees/index.ts';

/** Only their roofs and walls are different. */
const COATS: readonly Coat[] = [
  { wall: 0xf0e0be, roof: 0xb5432e, door: 0x2f7f80 },
  { wall: 0xe8c98a, roof: 0x3f7f8a, door: 0xc8442c },
  { wall: 0xefe6d4, roof: 0xc9852e, door: 0x3d5f92 },
];

type Scenery = Omit<Trees, 'view'> & { readonly view: Group };

/** Everything on the land that only stands there: houses, the tower and the forest. */
export function createScenery(plantedTrees: readonly Circle[]): Scenery {
  // In a test there is no window that could be asked.
  const wantsLessMotion =
    'matchMedia' in globalThis && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trees = createTrees(plantedTrees, !wantsLessMotion);
  const rowOf = (shape: BufferGeometry, spots: readonly Spot[]) => ({
    spots,
    mesh: createRow(
      shape,
      spots.flatMap((_, i) => COATS[i % COATS.length] ?? []),
    ),
  });
  const buildings = [
    rowOf(buildHouse(), HOUSES),
    rowOf(buildLighthouse(), [{ ...HILL, turn: 0.3 }]),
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
