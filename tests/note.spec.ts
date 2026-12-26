import { expect, test } from '@playwright/test';
import { open, pass } from './page.ts';

test('the yellow note has a list of what to check', async ({ page }) => {
  await open(page);
  const note = page.locator('.checklist');
  await expect(note).toBeHidden();

  await page.getByRole('button', { name: '1. Yes' }).click();
  await pass(page, 18);
  await expect(note.getByText('0 of 1')).toBeVisible();
  // On a phone the note begins folded, there one tap opens it.
  if (!(await page.getByText('Count the fingers').isVisible()))
    await note.locator('summary').click();
  await expect(page.getByText('Count the fingers')).toBeVisible();
});
