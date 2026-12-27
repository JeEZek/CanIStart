import { BoxGeometry, Color, Matrix4, Mesh, PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { createSight } from '../trees/sight.ts';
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

/** What the camera behind somebody at the start sees of this row. */
function lookAt(row: ReturnType<typeof createRow>) {
  const camera = new PerspectiveCamera(35, 16 / 9, 0.1, 2000);
  camera.position.set(0, 5, 49);
  camera.lookAt(0, 2, 38);
  camera.updateMatrixWorld();
  const sight = createSight();
  sight.look(camera);
  row.draw(sight);
  return row.view;
}

test('only what one sees is drawn', () => {
  const row = createRow(new Mesh(new BoxGeometry()), SPOTS, COATS);
  row.grow(1000);
  const view = lookAt(row);
  expect(view.count).toBe(2);
  const place = new Matrix4();
  view.getMatrixAt(0, place);
  const at = new Vector3().setFromMatrixPosition(place);
  expect(at.x).toBe(SPOTS[NEAR]?.x);
  expect(at.z).toBe(SPOTS[NEAR]?.z);
});

test('every building keeps its own coat, whoever else is in the picture', () => {
  const row = createRow(new Mesh(new BoxGeometry()), SPOTS, COATS);
  row.grow(1000);
  const { geometry } = lookAt(row);
  const wall = new Color().fromArray(geometry.getAttribute('wall').array, 0);
  expect(wall.getHex()).toBe(COATS[NEAR % COATS.length]?.wall);
});

test('before the wave comes there is nothing', () => {
  const row = createRow(new Mesh(new BoxGeometry()), SPOTS);
  row.grow(0);
  expect(lookAt(row).visible).toBe(false);
});
