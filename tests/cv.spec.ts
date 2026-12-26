import { expect, type Page, test } from '@playwright/test';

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
