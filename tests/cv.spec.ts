import { expect, type Page, test } from '@playwright/test';
import { changed, look, open, pass } from './page.ts';

const cvButton = (page: Page) => page.getByRole('button', { name: 'Kirill’s CV' });
const cv = (page: Page) => page.getByRole('dialog', { name: 'The CV of Kirill Pomaskin' });

async function openAndClose(page: Page): Promise<void> {
  await cvButton(page).click();
  await expect(cv(page)).toBeVisible();
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await expect(cv(page)).toBeHidden();
}

test('the CV opens without the game', async ({ page }) => {
  await page.route('**/*.js', (route) => route.abort());
  await page.goto('/');
  await openAndClose(page);
});

test('the CV opens in a browser that does not know the command of its button', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(HTMLButtonElement.prototype, 'commandForElement');
  });
  await page.route('/', async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    await route.fulfill({ response, body: html.replaceAll('commandfor=', 'data-unknown=') });
  });
  await page.goto('/');
  await openAndClose(page);
});

test('while somebody reads the CV the keys do nothing in the game', async ({ page }, info) => {
  await open(page);
  const before = await look(page, info.outputPath('before.png'));
  await cvButton(page).click();
  await cv(page).getByRole('heading').click();
  await page.keyboard.down('ArrowUp');
  await pass(page, 1);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('Escape');
  await expect(cv(page)).toBeHidden();
  const after = await look(page, info.outputPath('after.png'));
  expect(await changed(page, before, after)).toBeLessThan(0.02);
});

test('after the CV the keys belong to the game again', async ({ page }, info) => {
  await open(page);
  await openAndClose(page);
  await expect(cvButton(page)).not.toBeFocused();
  await page.keyboard.press('Space');
  await expect(cv(page)).toBeHidden();
  const standing = await look(page, info.outputPath('standing.png'));
  await page.keyboard.down('ArrowUp');
  await pass(page, 1);
  const running = await look(page, info.outputPath('running.png'));
  expect(await changed(page, standing, running)).toBeGreaterThan(0.05);
});
