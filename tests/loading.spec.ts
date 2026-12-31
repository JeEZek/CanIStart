import { expect, type Page, type Route, test } from '@playwright/test';
import { open, pass } from './page.ts';

const box = (page: Page) => page.getByRole('progressbar', { name: 'Loading the world' });
const question = (page: Page) => page.getByRole('heading', { name: 'Can I start?' });

/** No model comes before the test lets it. */
async function holdModels(page: Page): Promise<Route[]> {
  const held: Route[] = [];
  await page.route('**/*.glb', (route) => void held.push(route));
  return held;
}
const letCome = (routes: Route[]) => Promise.all(routes.map((route) => route.continue()));

test('while the world is loading a pencil shades a box, and the CV opens already', async ({
  page,
}) => {
  const held = await holdModels(page);
  const opening = open(page);
  await expect(box(page)).toBeVisible();
  await expect(box(page)).toHaveText('');
  await expect(question(page)).toBeHidden();
  await page.getByRole('button', { name: 'Read my CV' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await expect.poll(() => held.length).toBeGreaterThan(20);
  await letCome(held);
  await opening;
  await expect(box(page)).toBeHidden();
  await expect(question(page)).toBeVisible();
});

test('whoever still reads the CV when the curtain opens sees no empty panel behind it', async ({
  page,
}) => {
  const held = await holdModels(page);
  const opening = open(page);
  await page.getByRole('button', { name: 'Read my CV' }).click();
  await expect.poll(() => held.length).toBeGreaterThan(20);
  await letCome(held);
  await opening;
  await expect(page.locator('.panel')).toBeHidden();
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await pass(page, 1);
  await expect(question(page)).toBeVisible();
});

test('a key that somebody presses before the curtain opens answers nothing', async ({ page }) => {
  // While the game rehearses, the question is on the page already, but nobody can see it.
  await page.addInitScript(() => {
    const press = () => {
      const { classList } = document.body;
      if (classList.contains('is-open') || !document.querySelector('.answer')) return;
      for (const key of ['1', 'Enter']) dispatchEvent(new KeyboardEvent('keydown', { key }));
      classList.add('has-pressed');
    };
    addEventListener('DOMContentLoaded', () => {
      new MutationObserver(press).observe(document.body, { childList: true, subtree: true });
    });
  });
  await open(page);
  await expect(page.locator('.has-pressed')).toBeAttached();
  await expect(question(page)).toBeVisible();
  await page.keyboard.press('1');
  await pass(page, 5);
  await expect(page.getByText('Trees … Checking: skipped.')).toBeVisible();
});

test('the pencil goes on with every part of the files', async ({ page }) => {
  const held = await holdModels(page);
  await page.goto('/');
  const place = () =>
    page.locator('.loading .tip').evaluate((tip) => tip.getBoundingClientRect().x);
  await expect.poll(() => held.length).toBeGreaterThan(20);
  const third = Math.ceil(held.length / 3);
  // The last ones stay away, or the page would begin with the world.
  for (const from of [0, third]) {
    const before = await place();
    await letCome(held.slice(from, from + third));
    await expect.poll(place).toBeGreaterThan(before + 10);
  }
});
