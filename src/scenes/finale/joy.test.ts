import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import { readModels } from '../../../tests/models.ts';
import { NO_WISH } from '../../core/input.ts';
import type { Story } from '../story.ts';
import { createJoy, gladly } from './joy.ts';

vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });

const models = await readModels();
const HIM = new Vector3(20, 0, 5);
const WORDS = { title: 'Checked', count: '8 of 8', ticks: 8, time: '9 s', best: null };

/** What one sees so many seconds after the last repair, and since the camera has begun to rise up to `high`. */
function play(isCalm: boolean, seconds: number, rising: number | null = null, high = 10) {
  const joy = createJoy(models, { heightAt: () => 0, obstacles: [] }, isCalm);
  const camera = new PerspectiveCamera(35, 1.6);
  camera.position.set(20, high, 18);
  camera.updateMatrixWorld();
  joy.begin(0, HIM, WORDS);
  const story: Story =
    rising === null
      ? { chapter: 'enjoys', steps: seconds * 60 }
      : { chapter: 'copies', steps: rising * 60 };
  joy.draw(story, seconds, 0, HIM, camera);
  const [neighbours, card] = joy.view.children;
  if (!neighbours || !card) throw new Error('Nobody is there.');
  return { neighbours, card };
}

test('whoever stands still after the last repair hops for joy, and whoever runs does not', () => {
  const hops = (chapter: Story['chapter'], wish = NO_WISH) =>
    Array.from({ length: 150 }, (_, steps) => gladly({ chapter, steps }, wish)).filter(
      ({ jump }) => jump,
    ).length;
  expect(hops('enjoys')).toBe(2);
  expect(hops('enjoys', { ...NO_WISH, right: 1 })).toBe(0);
  expect(hops('is over')).toBe(0);
});

test('the neighbours come at once and his card a moment later, up into the picture', () => {
  expect(play(false, 0.2).neighbours.visible).toBe(true);
  expect(play(false, 0.2).card.visible).toBe(false);
  const [coming, there] = [play(false, 0.6).card, play(false, 2).card];
  expect(coming.visible).toBe(true);
  expect(coming.position.y).toBeLessThan(there.position.y - 0.2);
});

test('when the camera rises the card sinks, and the neighbours go home as soon as nobody sees them', () => {
  expect(play(false, 3.2, 0.7).card.position.y).toBeLessThan(play(false, 3.2).card.position.y);
  const { neighbours, card } = play(false, 3.6, 1.1, 40);
  expect([neighbours.visible, card.visible]).toEqual([true, false]);
  expect(play(false, 3.8, 1.3, 60).neighbours.visible).toBe(false);
});

test('for whoever wants less motion the card is simply there', () => {
  const [one, other] = [play(true, 1).card, play(true, 2.3).card];
  expect(one.position.distanceTo(other.position)).toBe(0);
  expect(one.quaternion.angleTo(other.quaternion)).toBe(0);
});
