import { expect, test } from '@playwright/test';
import { open, pass } from './page.ts';

test('the yellow note has a list on its front and a map on its back', async ({ page }) => {
  await open(page);
  const note = page.locator('.checklist');
  const map = page.getByRole('img', { name: 'Map' });
  await page.keyboard.press('m');
  await expect(note).toBeHidden();

  await page.getByRole('button', { name: '1. Yes' }).click();
  await pass(page, 18);
  await expect(note.getByText('0 of 3')).toBeVisible();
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
  // It lands from the middle of the screen only once, now it would hide the visitor.
  await expect(note).not.toHaveCSS('animation-name', 'lands');
});
