import { expect, test } from '@playwright/test';
import { changed, look, open, pass } from './page.ts';

test.use({ hasTouch: true });

test('a finger runs', async ({ page }, info) => {
  await open(page);
  const [x, y] = [200, 500];
  const fingers = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    fingers.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints as [] });
  const before = await look(page, info.outputPath('before.png'));
  const standing = await look(page, info.outputPath('standing.png'));
  expect(await changed(page, before, standing)).toBeLessThan(0.02);
  await touch('touchStart', [{ x, y }]);
  await touch('touchMove', [{ x, y: y - 100 }]);
  await pass(page, 1);
  await touch('touchEnd', []);
  const after = await look(page, info.outputPath('after.png'));
  expect(await changed(page, standing, after)).toBeGreaterThan(0.05);
});
