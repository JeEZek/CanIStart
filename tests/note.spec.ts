import { expect, type Page, test } from '@playwright/test';
import { open, pass } from './page.ts';

const map = (page: Page) => page.locator('.held-map');

/** Until the visitor may run. */
async function start(page: Page): Promise<void> {
  await page.getByRole('button', { name: '1. Yes' }).click();
  await pass(page, 18);
}

test('the yellow note has a list on its front and a map on its back', async ({ page }) => {
  await open(page);
  const note = page.locator('.checklist');
  const map = page.getByRole('img', { name: 'Map' });
  await page.keyboard.press('m');
  await expect(note).toBeHidden();

  await page.getByRole('button', { name: '1. Yes' }).click();
  await pass(page, 18);
  await expect(note.getByText('0 of 8')).toBeVisible();
  // On a phone the note begins folded, there one tap opens it.
  if (!(await page.getByText('Count the fingers').isVisible()))
    await note.locator('summary').click();
  await expect(page.getByText('Count the fingers')).toBeVisible();
  await expect(map).toBeHidden();

  await page.getByRole('button', { name: 'Map' }).click();
  await expect(map).toBeVisible();
  await expect(page.getByText('Count the fingers')).toBeHidden();
  const you = map.locator('.you');
  const before = await you.getAttribute('transform');
  await page.keyboard.down('ArrowUp');
  await pass(page, 1);
  await page.keyboard.up('ArrowUp');
  expect(await you.getAttribute('transform')).not.toBe(before);

  await page.keyboard.press('m');
  await expect(map).toBeHidden();
  await expect(page.getByText('Count the fingers')).toBeVisible();
  // It unfolds in its corner only once, now it has only been turned over.
  await expect(note).not.toHaveCSS('animation-name', 'unfolds');
});

test('Tab raises the map and puts it away, and whoever holds it only looks', async ({ page }) => {
  await open(page);
  // As long as the robot asks something, Tab goes from button to button.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Kirill’s CV' })).toBeFocused();
  await expect(map(page)).toBeHidden();
  await start(page);

  for (const key of ['Tab', 'Escape']) {
    await page.keyboard.press('Tab');
    await expect(map(page)).toBeInViewport({ ratio: 1 });
    await page.keyboard.press(key);
    await expect(map(page)).toBeHidden();
  }
  await page.keyboard.down('Tab');
  await expect(map(page)).toBeInViewport({ ratio: 1 });
  await pass(page, 0.4);
  await page.keyboard.up('Tab');
  await expect(map(page)).toBeHidden();
});

test.describe('for whoever wants less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the map is there at once', async ({ page }) => {
    await open(page);
    await start(page);
    await page.keyboard.press('Tab');
    await expect(map(page)).toBeVisible();
    const moving = await map(page).evaluate((view) => view.getAnimations({ subtree: true }).length);
    expect(moving).toBe(0);
  });
});
