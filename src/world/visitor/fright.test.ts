import { Object3D } from 'three/webgpu';
import { expect, test } from 'vitest';
import { createFright } from './fright.ts';

test('afterwards his eyes are small again at once, but his hair sinks slowly', () => {
  const head = new Object3D();
  const frighten = createFright(head);
  const [hair, face] = head.children;
  const isSeen = () => [hair?.visible, face?.visible];
  frighten({ rises: 0, blown: 0, stares: 0 }, 0);
  expect(isSeen()).toEqual([false, false]);
  frighten({ rises: 1, blown: 0, stares: 1 }, 1);
  expect(isSeen()).toEqual([true, true]);
  frighten({ rises: 0, blown: 0, stares: 0 }, 2);
  expect(isSeen()).toEqual([true, false]);
  expect(hair?.scale.y).toBeLessThan(0.9);
  frighten({ rises: 0, blown: 0, stares: 0 }, 4);
  expect(isSeen()).toEqual([false, false]);
});
