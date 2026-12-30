import { expect, type Page, test } from '@playwright/test';
import { open, pass } from './page.ts';

const cvButton = (page: Page) => page.getByRole('button', { name: 'Read my CV' });
const cv = (page: Page) => page.getByRole('dialog', { name: 'The CV of Kirill Pomaskin' });
const question = (page: Page) => page.getByRole('heading', { name: 'Can I start?' });

/** Something out of every part of it. */
const PARTS = [
  'Software Engineer | Python Backend',
  'OSINT Losena Ltd',
  'Self-employed',
  'Humane AI',
  'BridgeUpp',
  'FastAPI, REST APIs, gRPC',
  'Tel-Ran Educational Center',
  'Russian – native',
];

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

test('the whole CV is there without the game, and the way back never leaves the screen', async ({
  page,
}) => {
  await withoutGame(page);
  await page.goto('/');
  // With the keyboard only.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  const back = page.getByRole('button', { name: 'Back to the game' });
  await expect(back).toBeFocused();
  await expect(cv(page).getByRole('heading', { name: 'Kirill Pomaskin' })).toBeInViewport();
  for (const text of PARTS) await expect(cv(page).getByText(text)).toHaveCount(1);
  await expect(cv(page).getByRole('link', { name: 'Email me' })).toHaveAttribute(
    'href',
    /^mailto:/,
  );
  // His phone number stays private.
  expect(await cv(page).innerText()).not.toMatch(/(\d[ ()-]*){9}/);

  await page.keyboard.press('End');
  await expect(cv(page).getByText('Hebrew – conversational')).toBeInViewport({ ratio: 1 });
  for (const button of [back, ...(await cv(page).locator('form a').all())])
    await expect(button).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(cv(page)).toBeHidden();
});

test('whoever prints the open CV gets nothing but the CV', async ({ page }) => {
  await withoutGame(page);
  await page.goto('/');
  await cvButton(page).click();
  await page.emulateMedia({ media: 'print' });
  await expect(cv(page).getByText('Hebrew – conversational')).toBeVisible();
  await expect(page.getByRole('button')).toHaveCount(0);
});

test.describe('for whoever wants less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the CV is there at once, from the corner and from the last note', async ({ page }) => {
    await withoutGame(page);
    await page.goto('/');
    for (const look of ['', 'is-note']) {
      const moving = await page.locator('#cv').evaluate((dialog: HTMLDialogElement, className) => {
        dialog.className = className;
        dialog.showModal();
        const count = document.getAnimations().length;
        dialog.close();
        return count;
      }, look);
      expect(moving).toBe(0);
    }
  });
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
