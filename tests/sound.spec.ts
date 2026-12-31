import { expect, type Page, test } from '@playwright/test';
import { open, pass } from './page.ts';

/** Writes down every recording that the page asks for. */
function listen(page: Page): readonly string[] {
  const files: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.mp3')) files.push(request.url());
  });
  return files;
}

test('no recording is loaded before the first press, and none for whoever has turned the sound off', async ({
  page,
  context,
}) => {
  const files = listen(page);
  await open(page);
  await pass(page, 2);
  expect(files).toEqual([]);
  await page.getByRole('button', { name: '1. Yes' }).click();
  await expect(async () => {
    await pass(page, 0.5);
    expect(files.length).toBeGreaterThan(3);
  }).toPass();
  await page.getByRole('button', { name: 'Turn the sound off' }).click();
  await expect(page.getByRole('button', { name: 'Turn the sound on' })).toBeVisible();

  // The browser remembers it for the next visit.
  const again = await context.newPage();
  const others = listen(again);
  await open(again);
  await expect(again.getByRole('button', { name: 'Turn the sound on' })).toBeVisible();
  await again.getByRole('button', { name: '1. Yes' }).click();
  await pass(again, 3);
  expect(others).toEqual([]);
  // The key M does the same as the button.
  await again.keyboard.press('m');
  await expect(again.getByRole('button', { name: 'Turn the sound off' })).toBeVisible();
});
