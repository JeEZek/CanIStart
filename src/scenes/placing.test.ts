import { Group, Layers, type Object3D, Vector3 } from 'three/webgpu';
import { describe, expect, test } from 'vitest';
import { readModels } from '../../tests/models.ts';
import type { Circle } from '../core/walk.ts';
import type { Models } from '../shared/model.ts';
import { placeExtras } from './extras.ts';
import { placeThings } from './places.ts';
import { putDown, toThing, toWorld } from './placing.ts';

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

describe('something that is turned', () => {
  function place() {
    const thing = { view: new Group(), obstacles: [] as readonly Circle[] };
    const placed = putDown([{ ...spot, radius: 3, create: () => thing }], {} as Models);
    return { thing, placed, height: placed.all[0]?.height ?? 0 };
  }

  test('stands in the way there, also when it changes', () => {
    const { thing, placed, height } = place();
    thing.obstacles = [
      { x: 1, z: 2, radius: 0.5, top: 0.4, isFlat: true },
      { x: 0, z: 0, radius: 1 },
    ];
    const [low, high] = placed.obstacles;
    expect(low).toMatchObject({ ...toWorld(spot, { x: 1, z: 2 }), radius: 0.5, isFlat: true });
    expect(low?.top).toBeCloseTo(height + 0.4);
    expect(high).toMatchObject({ x: spot.x, z: spot.z, radius: 1 });
    expect(high?.top).toBeUndefined();
    thing.obstacles = [];
    expect(placed.obstacles).toEqual([]);
  });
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
