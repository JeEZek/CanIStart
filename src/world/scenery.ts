import { type BufferGeometry, Group, Mesh, type WebGPURenderer } from 'three/webgpu';
import { buildBench } from './buildings/bench.ts';
import { buildFarHouse, buildHouse } from './buildings/house.ts';
import { buildLamp } from './buildings/lamp.ts';
import { buildLighthouse } from './buildings/lighthouse.ts';
import { type Coat, painted } from './buildings/paint.ts';
import { createRow } from './buildings/row.ts';
import type { PlantedTree } from './forest.ts';
import { HILL, HOUSES } from './map.ts';
import { createTrees, type Trees } from './trees/index.ts';
import { createSight } from './trees/sight.ts';
import { BENCHES, LAMPS } from './village.ts';

/** Only their roofs, walls and doors are different. */
const COATS: readonly Coat[] = [
  { wall: 0xf0e0be, roof: 0xb5432e, door: 0x2f7f80 },
  { wall: 0xe8c98a, roof: 0x3f7f8a, door: 0xc8442c },
  { wall: 0xefe6d4, roof: 0xc9852e, door: 0x3d5f92 },
  { wall: 0xe6c3ae, roof: 0x7d4a34, door: 0x4f7a3c },
  { wall: 0xdfe2cd, roof: 0xb5432e, door: 0x3d5f92 },
];

const IN_THE_TOWER = 3.2;

/** Everything on the land that only stands there: the village, the tower and the forest. */
export function createScenery(
  plantedTrees: readonly PlantedTree[],
  renderer: WebGPURenderer,
): Trees {
  // In a test there is no window that could be asked.
  const wantsLessMotion =
    'matchMedia' in globalThis && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trees = createTrees(plantedTrees, !wantsLessMotion, renderer);
  const paintedMesh = (shape: BufferGeometry) => new Mesh(shape, painted);
  const tower = { near: paintedMesh(buildLighthouse()) };
  const lighthouse = createRow(tower, [{ ...HILL, turn: 0.3 }], COATS);
  const house = { near: paintedMesh(buildHouse()), far: paintedMesh(buildFarHouse()) };
  const rows = [
    createRow(house, HOUSES, COATS),
    createRow({ near: paintedMesh(buildLamp()) }, LAMPS, COATS),
    createRow({ near: buildBench() }, BENCHES),
    lighthouse,
  ];
  const view = new Group();
  view.add(trees.view, ...rows.flatMap(({ views }) => views));
  const sight = createSight();
  return {
    ...trees,
    view,
    draw(camera) {
      trees.draw(camera);
      sight.look(camera);
      for (const row of rows) row.draw(sight, camera.position);
      const { x, z } = camera.position;
      // Behind the hill the camera would stand in the tower, and one would see nothing but its walls.
      if (Math.hypot(x - HILL.x, z - HILL.z) < IN_THE_TOWER)
        for (const one of lighthouse.views) one.visible = false;
    },
    grow(grown) {
      trees.grow(grown);
      for (const row of rows) row.grow(grown);
    },
  };
}
