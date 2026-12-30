import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import type { Story } from '../story.ts';
import { createJoy } from './joy.ts';

vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });

const models = await readModels();
const HIM = new Vector3(20, 0, 5);
const WORDS = { title: 'Checked', count: '8 of 8', ticks: 8, time: '9 s', best: null };

/** What one sees so many seconds after the last repair. */
function play(isCalm: boolean, seconds: number, chapter: Story['chapter'] = 'enjoys') {
  const joy = createJoy(models, { heightAt: () => 0, obstacles: [] }, isCalm);
  const camera = new PerspectiveCamera(35, 1.6);
  camera.position.set(20, 10, 18);
  camera.updateMatrixWorld();
  joy.begin(0, HIM, WORDS);
  joy.draw({ chapter: 'enjoys', steps: 0 }, seconds, HIM, camera);
  joy.draw({ chapter, steps: 0 }, seconds, HIM, camera);
  const [neighbours, card] = joy.view.children;
  if (!neighbours || !card) throw new Error('Nobody is there.');
  return { neighbours, card };
}

test('the neighbours come at once and his card a moment later, up into the picture', () => {
  expect(play(false, 0.2).neighbours.visible).toBe(true);
  expect(play(false, 0.2).card.visible).toBe(false);
  const [coming, there] = [play(false, 0.6).card, play(false, 2).card];
  expect(coming.visible).toBe(true);
  expect(coming.position.y).toBeLessThan(there.position.y - 0.2);
});

test('afterwards the card is gone, and the neighbours are at home again', () => {
  const { neighbours, card } = play(false, 5, 'returns');
  expect([neighbours.visible, card.visible]).toEqual([false, false]);
});

test('for whoever wants less motion the card is simply there', () => {
  const [one, other] = [play(true, 1).card, play(true, 2.3).card];
  expect(one.position.distanceTo(other.position)).toBe(0);
  expect(one.quaternion.angleTo(other.quaternion)).toBe(0);
});
