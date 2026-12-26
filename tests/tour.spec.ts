import { expect, test } from '@playwright/test';
import { open, pass, watchErrors } from './page.ts';

test('the tour starts by itself', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, '/?speed&tour');
  await pass(page, 8);
  await expect(page.getByText('Building a cool game…')).toBeVisible();
  expect(errors).toEqual([]);
});

test('nobody else loads anything of the tour', async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', (request) => loaded.push(request.url()));
  await open(page);
  expect(loaded.filter((address) => address.includes('tour'))).toEqual([]);
});
