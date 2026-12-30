import { expect, type Page, test } from '@playwright/test';
import { expectApart, open, pass } from './page.ts';

const note = (page: Page) => page.locator('.checklist');
const map = (page: Page) => page.locator('.held-map');
const task = (page: Page) => page.getByRole('checkbox', { name: 'Count the fingers' });

/** Until the visitor may run. */
async function start(page: Page): Promise<void> {
  await page.getByRole('button', { name: '1. Yes' }).click();
  await pass(page, 18);
}

test('the yellow note is a list, and a click on it raises the map', async ({ page }) => {
  await open(page);
  await expect(note(page)).toBeHidden();
  await start(page);
  await expect(note(page).getByText('0 of 8')).toBeVisible();
  // On a phone the note begins folded, there one tap opens it.
  if (!(await task(page).isVisible())) await note(page).locator('summary').click();
  await expect(task(page)).toBeVisible();
  await expect(map(page)).toBeHidden();

  await note(page).evaluate((view) => Promise.all(view.getAnimations().map((one) => one.finished)));
  const before = await note(page).boundingBox();
  await note(page).locator('ul').click();
  await expect(map(page)).toBeInViewport({ ratio: 1 });
  // Whoever listens to the page still has the list.
  await expect(task(page)).toBeVisible();
  await page.mouse.click(200, 500);
  await expect(map(page)).toBeHidden();
  // The note has not moved, it would hide the visitor.
  expect(await note(page).boundingBox()).toEqual(before);
});

test('the note with the name covers neither the list nor the program of the robot', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: '1. Yes' }).click();
  await pass(page, 5);
  await expectApart(page, ['header button', '.editor-bar', '.editor-tools', '.editor-list']);
  await pass(page, 13);
  await expectApart(page, ['header button', '.checklist', '.panel']);
});

test('Tab raises the map and puts it away, and whoever holds it only looks', async ({ page }) => {
  await open(page);
  // As long as the robot asks something, Tab goes from button to button.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Read my CV' })).toBeFocused();
  await expect(map(page)).toBeHidden();
  await start(page);

  for (const key of ['Tab', 'Escape']) {
    await page.keyboard.press('Tab');
    await expect(map(page)).toBeInViewport({ ratio: 1 });
    await page.keyboard.press(key);
    await expect(map(page)).toBeHidden();
  }
  await page.keyboard.down('Tab');
  await expect(map(page)).toBeInViewport({ ratio: 1 });
  await pass(page, 0.4);
  await page.keyboard.up('Tab');
  await expect(map(page)).toBeHidden();
});

test('Enter on the title of the list is not an answer for the robot', async ({ page }) => {
  await open(page);
  await start(page);
  // He runs out of the world, and the robot comes after him.
  await page.keyboard.down('ArrowDown');
  await pass(page, 5);
  await page.keyboard.up('ArrowDown');
  const question = page.getByRole('heading', { name: 'Can I start here too?' });
  await expect(question).toBeVisible();
  await note(page).locator('summary').focus();
  await page.keyboard.press('Enter');
  await pass(page, 1);
  await expect(question).toBeVisible();
  // Without it Enter is the first answer, as before.
  await note(page).locator('summary').blur();
  await page.keyboard.press('Enter');
  await pass(page, 1);
  await expect(question).toBeHidden();
});

test.describe('for whoever wants less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the map is there at once, and nothing moves on it but the visitor', async ({ page }) => {
    await open(page);
    await start(page);
    await page.keyboard.press('Tab');
    await expect(map(page)).toBeVisible();
    const moving = await map(page).evaluate((view) => view.getAnimations({ subtree: true }).length);
    expect(moving).toBe(0);

    const picture = () =>
      map(page)
        .locator('canvas')
        .last()
        .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
    const standing = await picture();
    await pass(page, 1);
    expect(await picture()).toBe(standing);
    await page.keyboard.down('ArrowUp');
    await pass(page, 1);
    await page.keyboard.up('ArrowUp');
    expect(await picture()).not.toBe(standing);
  });
});
