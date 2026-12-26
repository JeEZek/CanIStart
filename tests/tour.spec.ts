import { expect, test } from '@playwright/test';
import { open, PICTURE_MS, pass, watchErrors } from './page.ts';

test('the tour starts by itself, and after Escape a sheet shows its numbers', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, '/?speed&tour');
  await pass(page, 8);
  await expect(page.getByText('Building a cool game…')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.clock.fastForward(PICTURE_MS);
  await expect(page.getByRole('heading', { name: '10 frames per second' })).toBeVisible();
  await expect(page.getByText('The tour was stopped before its end.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('nobody else loads anything of the tour', async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', (request) => loaded.push(request.url()));
  await open(page);
  expect(loaded.filter((address) => address.includes('tour'))).toEqual([]);
});
