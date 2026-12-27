import { expect, test } from '@playwright/test';
import { open, PICTURE_MS, pass, watchErrors } from './page.ts';

test('the tour starts by itself, and after Escape a sheet shows its numbers', async ({ page }) => {
  const errors = watchErrors(page);
  await page.route('/speed', (route) => route.fulfill({ status: 204 }));
  await open(page, '/?speed&tour=send');
  await pass(page, 8);
  await expect(page.getByText('Building a cool game…')).toBeVisible();
  const sending = page.waitForRequest('/speed');
  await page.keyboard.press('Escape');
  await page.clock.fastForward(PICTURE_MS);

  await expect(page.getByRole('heading', { name: '10 frames per second' })).toBeVisible();
  await expect(page.getByText('The tour was stopped before its end.')).toBeVisible();
  await expect(page.getByText('Sent. Thank you!')).toBeVisible();
  const result = (await sending).postDataJSON();
  expect(result).toMatchObject({ ended: 'stopped', wasHidden: false });
  expect(result.looks[0]).toContain('100 % of the pixels');
  expect(result.builds).toMatchObject({ average: 10, slowestSecond: 10, longestStopMs: 100 });
  expect(errors).toEqual([]);
});

test('nobody else loads anything of the tour', async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', (request) => loaded.push(request.url()));
  await open(page);
  expect(loaded.filter((address) => address.includes('tour'))).toEqual([]);
});
