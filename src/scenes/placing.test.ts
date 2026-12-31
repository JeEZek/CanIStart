import { Group, Layers, type Object3D, Vector3 } from 'three/webgpu';
import { describe, expect, test } from 'vitest';
import { readModels } from '../../tests/models.ts';
import type { Act } from '../core/act.ts';
import { NO_WISH, type Wish } from '../core/input.ts';
import { type Circle, STILL, type Walker } from '../core/walk.ts';
import type { Models } from '../shared/model.ts';
import { clock, RUNS_AT, SPANS } from '../world/building/clock.ts';
import { placeExtras } from './extras.ts';
import { placeThings } from './places.ts';
import { putDown } from './placing.ts';
import { toThing, toWorld } from './spot.ts';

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
    const heard: { visitor: Walker; wish: Wish }[] = [];
    const thing = {
      view: new Group(),
      obstacles: [] as readonly Circle[],
      act: null as Act | null,
      step: (visitor: Walker, _: boolean, wish: Wish) => void heard.push({ visitor, wish }),
    };
    const placed = putDown([{ ...spot, radius: 3, create: () => thing }], {} as Models);
    return { thing, placed, heard, height: placed.all[0]?.height ?? 0 };
  }

  test('takes him along in the large world and hears in its own one where he is', () => {
    const { thing, placed, heard, height } = place();
    const walker = { ...STILL, x: 1, y: 0.5, z: 2, turn: 0.3, speedX: 2, speedZ: -1 };
    thing.act = { deed: 'slides', walker, part: 0.4 };
    const { act } = placed;
    expect(act).toMatchObject({ deed: 'slides', part: 0.4 });
    expect(act?.walker).toMatchObject(toWorld(spot, walker));
    expect(act?.walker.y).toBe(height + 0.5);
    placed.step(act?.walker ?? STILL);
    for (const key of ['x', 'y', 'z', 'turn', 'speedX', 'speedZ'] as const)
      expect(heard[0]?.visitor[key], key).toBeCloseTo(walker[key]);
    thing.act = null;
    expect(placed.act).toBeNull();
  });

  test('hears in its own world where he wants to go', () => {
    const { placed, heard } = place();
    placed.step(STILL, null, { ...NO_WISH, right: 0.6, ahead: 0.8 });
    const wish = heard[0]?.wish ?? NO_WISH;
    const way = toWorld({ x: 0, z: 0, turn: spot.turn }, { x: wish.right, z: -wish.ahead });
    expect(way.x).toBeCloseTo(0.6);
    expect(way.z).toBeCloseTo(-0.8);
  });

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

test('nothing is there until the arrow stamps it, and then it stands exactly at its place', async () => {
  const { view, all, grow } = placeThings(await readModels());
  const eye = new Vector3(0, 86, 115);
  const lookAt = (now: number) => {
    clock.value = now;
    grow(eye, false);
    return view.children.map(({ visible, position }) => (visible ? position.y : null));
  };
  const [comes, ends] = SPANS.things;
  expect(lookAt(comes - 0.2)).toEqual(all.map(() => null));
  const counts = [0.05, 0.2, 0.5, 1].map((part) => {
    const seen = lookAt(comes + (ends - comes) * part);
    return seen.filter((high) => high !== null).length;
  });
  expect(counts).toEqual(counts.toSorted((one, other) => one - other));
  expect(counts[0]).toBeLessThan(all.length);
  expect(counts.at(-1)).toBe(all.length);
  expect(lookAt(RUNS_AT)).toEqual(all.map(({ height }) => height));
  for (const { scale } of view.children) expect(scale.toArray()).toEqual([1, 1, 1]);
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
    clock.value = RUNS_AT;
    grow(new Vector3(0, 5, 20), true);
    const before = shown(view);
    grow(new Vector3(0, 60, 120), false);
    expect(shown(view)).toBe(before);
  }
});

test('a steep floor leads down in the direction in which its thing is turned', () => {
  const steepAt = (x: number) => (x > 0 ? { x: 1, z: 0 } : null);
  const create = () => ({ view: new Group(), obstacles: [], slopeAt: steepAt });
  const { slopeAt } = putDown([{ ...spot, radius: 1, create }], {} as Models);
  const [steep, flat] = [toWorld(spot, { x: 1, z: 0 }), toWorld(spot, { x: -1, z: 0 })];
  const down = slopeAt(steep.x, steep.z);
  expect(down?.x).toBeCloseTo(steep.x - spot.x);
  expect(down?.z).toBeCloseTo(steep.z - spot.z);
  expect(slopeAt(flat.x, flat.z)).toBeNull();
});
