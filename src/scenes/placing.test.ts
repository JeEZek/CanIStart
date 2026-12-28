import { Layers, type Object3D, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { readModels } from '../../tests/models.ts';
import { placeExtras } from './extras.ts';
import { placeThings } from './places.ts';
import { toThing, toWorld } from './placing.ts';

// The signs are written on a canvas. Nobody reads them here.
Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => null }) } });

const spot = { x: 10, z: 20, turn: 0.7 };

test('there and back again is the same point', () => {
  const back = toThing(spot, toWorld(spot, { x: 3, z: -4 }));
  expect(back.x).toBeCloseTo(3);
  expect(back.z).toBeCloseTo(-4);
});

test('a thing that is turned by a quarter looks to the right', () => {
  const inFront = toWorld({ ...spot, turn: Math.PI / 2 }, { x: 0, z: 2 });
  expect(inFront.x).toBeCloseTo(12);
  expect(inFront.z).toBeCloseTo(20);
});

test('nothing disappears when the camera rises above the village', async () => {
  const camera = new Layers();
  const shown = (view: Object3D) => {
    const parts: Object3D[] = [];
    view.traverseVisible((part) => {
      if (part.layers.test(camera)) parts.push(part);
    });
    return parts.length;
  };
  for (const { view, grow } of [placeThings(await readModels()), placeExtras(await readModels())]) {
    grow(1000, new Vector3(0, 5, 20), true);
    const before = shown(view);
    grow(1000, new Vector3(0, 60, 120), false);
    expect(shown(view)).toBe(before);
  }
});
