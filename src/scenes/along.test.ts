import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { STILL, type Walker } from '../core/walk.ts';
import { AWAY, lensBehind, STANDS } from '../world/camera.ts';
import { groundAt, HALF, heightAt, isInside, STOPS_INSIDE } from '../world/map.ts';
import { createAlong } from './along.ts';

const LONG = 200;

/** The camera after some steps with somebody who does not move, and the canvas on which the wheel turns. */
function standWith(visitor: Partial<Walker>, wheel = 0) {
  const canvas = new EventTarget() as HTMLElement;
  const along = createAlong(new PerspectiveCamera(35, 1.6), canvas);
  if (wheel !== 0)
    canvas.dispatchEvent(Object.assign(new Event('wheel'), { deltaY: wheel, deltaMode: 0 }));
  for (let i = 0; i < LONG; i++) along.look({ ...STILL, ...visitor });
  const { eye } = along.shot();
  const { x, y, z } = { ...STILL, ...visitor };
  const middle = new Vector3(x, y + 0.5, z);
  const away = eye.distanceTo(middle) / Math.hypot(STANDS.high, STANDS.behind);
  return { eye, middle, him: along.him, away };
}

test('the camera stands on the same side of him wherever he runs', () => {
  const still = standWith({ x: 3, z: 5 });
  const running = standWith({ x: 3, z: 5, turn: 2, speedX: -5, speedZ: 5 });
  expect(running.eye.toArray()).toEqual(still.eye.toArray());
  expect(still.eye.x).toBeCloseTo(3);
  expect(still.eye.z).toBeGreaterThan(5);
});

test('the wheel brings it nearer and farther, but not without end', () => {
  expect(standWith({}).away).toBeCloseTo(AWAY.usual);
  expect(standWith({}, -200).away).toBeLessThan(AWAY.usual);
  expect(standWith({}, 200).away).toBeGreaterThan(AWAY.usual);
  expect(standWith({}, -9000).away).toBeCloseTo(AWAY.near);
  expect(standWith({}, 9000).away).toBeCloseTo(AWAY.far);
});

test('it hardly moves when he jumps, and climbs with him when he stays up', () => {
  const along = createAlong(new PerspectiveCamera(35, 1.6), new EventTarget() as HTMLElement);
  along.look(STILL);
  const low = along.shot().eye.y;
  for (let i = 0; i < 20; i++) along.look({ ...STILL, y: 0.9 * Math.sin((i / 20) * Math.PI) });
  expect(along.shot().eye.y - low).toBeLessThan(0.5);
  for (let i = 0; i < LONG; i++) along.look({ ...STILL, y: 2.75 });
  expect(along.shot().eye.y - low).toBeCloseTo(2.75);
});

test('it knows where in the picture he stands, on every screen and however far away it is', () => {
  for (const [aspect, x, wheel] of [
    [1.6, 0, 0],
    [2.4, 47, 0],
    [0.5, -47, 9000],
    [1, 3, -9000],
  ] as const) {
    const canvas = new EventTarget() as HTMLElement;
    const camera = new PerspectiveCamera(lensBehind(aspect), aspect);
    const along = createAlong(camera, canvas);
    canvas.dispatchEvent(Object.assign(new Event('wheel'), { deltaY: wheel, deltaMode: 0 }));
    for (let i = 0; i < LONG; i++) along.look({ ...STILL, x });
    const { eye, target } = along.shot();
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const seen = new Vector3(x, STILL.y + 0.5, STILL.z).project(camera);
    expect(along.him.right).toBeCloseTo(seen.x);
    expect(along.him.up).toBeCloseTo(seen.y);
  }
});

test('it stays away from the painted walls, and the visitor stays in the picture', () => {
  expect(standWith({ x: 20 }).eye.x).toBeCloseTo(20);
  expect(standWith({ x: 20 }).him.right).toBe(0);
  for (const side of [-1, 1]) {
    const { eye, him } = standWith({ x: side * 47 });
    expect(Math.abs(eye.x)).toBeLessThan(45);
    expect(him.right * side).toBeGreaterThan(0.3);
    expect(him.right * side).toBeLessThan(0.7);
  }
  expect(standWith({ x: 60 }).eye.x).toBeCloseTo(60);
});

test.each([
  ['a computer', 1.6],
  ['a very wide screen', 3.5],
  ['a phone', 0.46],
])('before a wall it only gets slower, and at the wall it stands: %s', (_, aspect) => {
  const STEP = 0.09;
  for (const side of [-1, 1]) {
    const camera = new PerspectiveCamera(lensBehind(aspect), aspect);
    const along = createAlong(camera, new EventTarget() as HTMLElement);
    const placeFor = (x: number) => {
      along.look({ ...STILL, x: side * x });
      return along.shot().eye.x * side;
    };
    let before = placeFor(20);
    let fastest = STEP;
    for (let x = 20 + STEP; x < STOPS_INSIDE; x += STEP) {
      const now = placeFor(x);
      const way = now - before;
      expect(way, `${x}`).toBeLessThan(fastest + 1e-9);
      expect(way, `${x}`).toBeGreaterThan(0);
      fastest = way;
      before = now;
    }
    expect(fastest).toBeLessThan(STEP / 10);
  }
});

test.each([
  ['near', -9000],
  ['usual', 0],
  ['far', 9000],
])('no hill stands between the camera and the visitor, wherever he is: %s', (_, wheel) => {
  for (let x = -HALF + 1; x < HALF; x += 3)
    for (let z = -HALF + 1; z < HALF; z += 3) {
      const y = heightAt(x, z);
      const { eye, middle } = standWith({ x, y, z }, wheel);
      for (let part = 0.1; part <= 1; part += 0.1) {
        const at = middle.clone().lerp(eye, part);
        if (isInside(at.x, at.z)) expect(at.y, `${x}, ${z}`).toBeGreaterThan(groundAt(at.x, at.z));
      }
    }
});
