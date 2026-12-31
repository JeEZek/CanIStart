import { expect, type Page, test } from '@playwright/test';
import { expectApart, open, pass } from './page.ts';

/** Lets the robot build his world, until the visitor stands on the road. */
async function land(page: Page): Promise<void> {
  await open(page);
  await page.getByRole('button', { name: '1. Yes' }).click();
  await pass(page, 18);
}

test('the keys show how one plays, and each group goes as soon as he has done it', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'A phone has a stick and a button.');
  await land(page);
  const [run, jump] = ['run', 'jump'].map((hasText) => page.locator('.keys div', { hasText }));
  if (!run || !jump) throw new Error('no keys');
  await expect(run).toBeVisible();
  await expect(jump).toBeVisible();
  await expect(page.locator('.panel')).toBeHidden();
  await page.keyboard.down('ArrowUp');
  await pass(page, 1.5);
  await page.keyboard.up('ArrowUp');
  await expect(run).toBeHidden();
  await expect(jump).toBeVisible();
  await page.keyboard.press('Space');
  await pass(page, 0.5);
  await expect(jump).toBeHidden();
});

for (const [width, height] of [
  [1280, 720],
  [1024, 500],
  [480, 800],
] as const)
  test(`in a window of ${width} to ${height} the keys lie on nothing else`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'A phone has a stick and a button.');
    await page.setViewportSize({ width, height });
    await land(page);
    await expectApart(page, ['header button', '.sound', '.checklist', '.keys']);
    const box = await page.locator('.keys').boundingBox();
    expect(box && box.y + box.height).toBeLessThanOrEqual(height);
  });

test('a phone shows no keys', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Only a phone has a stick and a button.');
  await land(page);
  await expect(page.locator('.keys')).toHaveCount(0);
});
