import { expect, type Page, test } from '@playwright/test';
import { open, pass, watchErrors } from './page.ts';

const question = (page: Page) => page.getByRole('heading', { name: 'Can I start here too?' });

/** He runs towards us until the robot comes after him. The question waits until the robot has landed. */
async function runAway(page: Page): Promise<void> {
  await page.keyboard.down('ArrowDown');
  await pass(page, 3.4);
  await expect(question(page)).toBeHidden();
  await pass(page, 1.6);
  await page.keyboard.up('ArrowDown');
  await expect(question(page)).toBeVisible();
}

test('the robot comes after whoever leaves the world, and throws him back', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  await page.getByRole('button', { name: '1. Yes' }).click();
  await pass(page, 18);
  await runAway(page);
  await page.getByRole('button', { name: 'Not yet, I am still checking' }).click();
  await pass(page, 1);
  await expect(page.getByText('I will wait.')).toBeVisible();
  await pass(page, 1.5);
  await expect(question(page)).toBeHidden();
  expect(errors).toEqual([]);
});
