import { expect, test } from '@playwright/test';
import { changed, look, open, pass } from './page.ts';

// Without wind nothing but the visitor moves, so one sees that it is the finger that moves him.
test.use({ hasTouch: true, contextOptions: { reducedMotion: 'reduce' } });

test('a finger runs, even if it starts on the hint of the panel', async ({ page }, info) => {
  await open(page);
  await page.getByRole('button', { name: '1. Yes' }).tap();
  // The camera needs a few seconds until it stands still.
  await pass(page, 20);
  const hint = await page.getByText('to run. Space to jump.').boundingBox();
  if (!hint) throw new Error('the hint is missing');
  const x = hint.x + hint.width / 2;
  const y = hint.y + hint.height / 2;

  const fingers = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    fingers.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints as [] });
  const before = await look(page, info.outputPath('before.png'));
  const standing = await look(page, info.outputPath('standing.png'));
  expect(await changed(page, before, standing)).toBeLessThan(0.1);
  await touch('touchStart', [{ x, y }]);
  await touch('touchMove', [{ x, y: y - 100 }]);
  await pass(page, 1);
  await touch('touchEnd', []);
  const after = await look(page, info.outputPath('after.png'));
  expect(await changed(page, standing, after)).toBeGreaterThan(0.3);
});
