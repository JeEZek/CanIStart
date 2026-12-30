import { Bone, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import type { Land } from '../../core/walk.ts';
import { createClappers } from './clapping.ts';
import { GUESTS } from './guests.ts';

const models = await readModels();
const MEADOW: Land = { heightAt: () => 0, obstacles: [] };
const FOREST: Land = { ...MEADOW, obstacles: [{ x: 20, z: 5, radius: 9 }] };
const HIM = new Vector3(20, 0, 5);

function play(land: Land, seconds: number) {
  const clappers = createClappers(models, land);
  clappers.begin(HIM);
  for (let now = 0; now <= seconds; now += 1 / 60) clappers.draw(now, now, HIM);
  const bodies = clappers.view.children.filter((one): one is Bone => one instanceof Bone);
  const homes = GUESTS.map(({ model, bone }) => models[model].parts([bone])[bone]?.scale.x ?? 0);
  return { clappers, bodies, homes };
}

test('the neighbours come running from their homes, stand around him and look at him', () => {
  const comes = play(MEADOW, 0.1).bodies.map(({ position }) => position.distanceTo(HIM));
  expect(Math.max(...comes)).toBeGreaterThan(8);
  expect(Math.max(...comes)).toBeLessThan(9.5);
  const { bodies } = play(MEADOW, 3);
  expect(bodies).toHaveLength(GUESTS.length);
  for (const { position, rotation } of bodies) {
    const [x, z] = [HIM.x - position.x, HIM.z - position.z];
    expect(Math.hypot(x, z)).toBeLessThan(3);
    expect(Math.sin(rotation.y) * x + Math.cos(rotation.y) * z).toBeGreaterThan(1);
  }
});

test('nobody is there twice, and afterwards everybody is at home again', () => {
  const { clappers, homes } = play(MEADOW, 2);
  expect(Math.max(...homes)).toBeLessThan(0.001);
  clappers.end();
  expect(clappers.view.visible).toBe(false);
  for (const { model, bone } of GUESTS) expect(models[model].parts([bone])[bone]?.scale.x).toBe(1);
});

test('where there is no room they stay at home', () => {
  const { bodies, homes } = play(FOREST, 2);
  for (const { scale } of bodies) expect(scale.x).toBeLessThan(0.001);
  expect(Math.min(...homes)).toBe(1);
});
