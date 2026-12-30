import { BoxGeometry, Color, Matrix4, Mesh, PerspectiveCamera, Vector3 } from 'three/webgpu';
import { beforeEach, expect, test } from 'vitest';
import { clock, RUNS_AT, SPANS } from '../building/clock.ts';
import { createSight } from '../trees/sight.ts';
import { buildFarHouse, buildHouse } from './house.ts';
import { createRow } from './row.ts';

const COATS = [
  { wall: 0xff0000, roof: 0, door: 0 },
  { wall: 0x00ff00, roof: 0, door: 0 },
];
/** Beside the camera, near in front of it and far away. */
const SPOTS = [
  { x: 30, z: 38, turn: 0 },
  { x: 1, z: 30, turn: 0 },
  { x: -2, z: -30, turn: 0 },
];
const NEAR = 1;

/** The world is built. */
beforeEach(() => {
  clock.value = RUNS_AT;
});

/** What the camera behind somebody at the start sees of this row. */
function lookAt(row: ReturnType<typeof createRow>) {
  const camera = new PerspectiveCamera(35, 16 / 9, 0.1, 2000);
  camera.position.set(0, 5, 49);
  camera.lookAt(0, 2, 38);
  camera.updateMatrixWorld();
  const sight = createSight();
  sight.look(camera);
  row.draw(sight, camera.position);
  const [near, far] = row.views;
  if (!near || !far) throw new Error('there are no views');
  return { near, far };
}

test('only what one sees is drawn, and what is far away has no shadow', () => {
  const row = createRow({ near: new Mesh(new BoxGeometry()) }, SPOTS, COATS);
  const { near, far } = lookAt(row);
  expect(near.count).toBe(1);
  expect(far.count).toBe(1);
  expect(near.castShadow).toBe(true);
  expect(far.castShadow).toBe(false);
  const place = new Matrix4();
  near.getMatrixAt(0, place);
  const at = new Vector3().setFromMatrixPosition(place);
  expect(at.x).toBe(SPOTS[NEAR]?.x);
  expect(at.z).toBe(SPOTS[NEAR]?.z);
});

test('every building keeps its own coat, whoever else is in the picture', () => {
  const row = createRow({ near: new Mesh(new BoxGeometry()) }, SPOTS, COATS);
  const { near } = lookAt(row);
  const wall = new Color().fromArray(near.geometry.getAttribute('wall').array, 0);
  expect(wall.getHex()).toBe(COATS[NEAR % COATS.length]?.wall);
});

test('before the arrow comes with the houses there is nothing, and then they fall from above', () => {
  const row = createRow({ near: new Mesh(new BoxGeometry()) }, SPOTS);
  const [comes, ends] = SPANS.houses;
  clock.value = comes - 0.2;
  const { near, far } = lookAt(row);
  expect(near.visible || far.visible).toBe(false);
  const highest = Array.from({ length: 60 }, (_, i) => {
    clock.value = comes - 0.2 + (i / 60) * (ends - comes + 0.2);
    lookAt(row);
    const place = new Matrix4();
    if (near.count > 0) near.getMatrixAt(0, place);
    return new Vector3().setFromMatrixPosition(place).y;
  });
  expect(Math.max(...highest)).toBeGreaterThan(10);
  expect(near.count + far.count).toBe(2);
});

test('only while the world is built one sees the shadows of far houses from above', () => {
  const row = createRow({ near: new Mesh(new BoxGeometry()) }, SPOTS);
  const eye = new Vector3(0, 87, 116);
  const [, far] = row.views;
  for (const [now, hasShadow] of [
    [RUNS_AT - 1, true],
    [RUNS_AT, false],
  ] as const) {
    clock.value = now;
    row.draw(createSight(), eye);
    expect(far?.castShadow).toBe(hasShadow);
  }
});

test('a house that is far away costs a quarter of a near one, and it is as large', () => {
  const [near, far] = [buildHouse(), buildFarHouse()];
  expect((far.index?.count ?? 0) * 3.5).toBeLessThan(near.index?.count ?? 0);
  for (const one of [near, far]) one.computeBoundingBox();
  const size = (one: typeof near) => one.boundingBox?.getSize(new Vector3()) ?? new Vector3();
  expect(size(near).distanceTo(size(far))).toBeLessThan(0.2);
});
