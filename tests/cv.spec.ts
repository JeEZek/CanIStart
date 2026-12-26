import { expect, type Page, test } from '@playwright/test';
import { open, pass } from './page.ts';

const cvButton = (page: Page) => page.getByRole('button', { name: 'Kirill’s CV' });
const cv = (page: Page) => page.getByRole('dialog', { name: 'The CV of Kirill Pomaskin' });
const hint = (page: Page) => page.getByText('use the arrow keys to run');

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

test('while somebody reads the CV the keys do nothing in the game', async ({ page }) => {
  await open(page);
  await cvButton(page).click();
  await cv(page).getByRole('heading').click();
  // After such a long way he would not need the hint any more.
  await page.keyboard.down('ArrowUp');
  await pass(page, 20);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('Escape');
  await expect(cv(page)).toBeHidden();
  await expect(hint(page)).toBeVisible();
});

test('after the CV the keys belong to the game again', async ({ page }) => {
  await open(page);
  await openAndClose(page);
  await expect(cvButton(page)).not.toBeFocused();
  await page.keyboard.press('Space');
  await expect(cv(page)).toBeHidden();
  await page.keyboard.down('ArrowUp');
  await pass(page, 5);
  await expect(hint(page)).toBeHidden();
});
