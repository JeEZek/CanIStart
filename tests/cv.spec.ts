import { expect, type Page, test } from '@playwright/test';
import { open, pass } from './page.ts';

const cvButton = (page: Page) => page.getByRole('button', { name: 'Read my CV' });
const cv = (page: Page) => page.getByRole('dialog', { name: 'The CV of Kirill Pomaskin' });
const question = (page: Page) => page.getByRole('heading', { name: 'Can I start?' });

/** The button of the CV does not need the code of the game, not even in an older browser: some lines in index.html help it there. */
const withoutGame = (page: Page) => page.route('**/*.js', (route) => route.abort());

async function openAndClose(page: Page): Promise<void> {
  await cvButton(page).click();
  await expect(cv(page)).toBeVisible();
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await expect(cv(page)).toBeHidden();
}

test('the CV opens without the game', async ({ page }) => {
  await withoutGame(page);
  await page.goto('/');
  await openAndClose(page);
});

test('the CV opens in a browser that does not know the command of its button', async ({ page }) => {
  await withoutGame(page);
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
  await cv(page).getByRole('heading', { name: 'Kirill Pomaskin' }).click();
  await page.keyboard.press('Enter');
  await page.keyboard.press('1');
  await pass(page, 1);
  await page.keyboard.press('Escape');
  await expect(cv(page)).toBeHidden();
  await expect(question(page)).toBeVisible();
});

test('after the CV the keys belong to the game again', async ({ page }) => {
  await open(page);
  await openAndClose(page);
  await expect(cvButton(page)).not.toBeFocused();
  await page.keyboard.press('Space');
  await expect(cv(page)).toBeHidden();
  await page.keyboard.press('1');
  await pass(page, 1);
  await expect(page.getByText('untitled.game')).toBeVisible();
});

test('an answer keeps the focus while the clock of the robot goes on', async ({ page }) => {
  await open(page);
  const answer = page.getByRole('button', { name: '3. No, just show me the CV' });
  await answer.focus();
  await pass(page, 2);
  await expect(page.getByText(/23h 59m 5[78]s/)).toBeVisible();
  await expect(answer).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(cv(page)).toBeVisible();
});
