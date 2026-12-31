import { expect, type Page, type TestInfo, test } from '@playwright/test';
import { createThumbs } from './fingers.ts';
import { readModels } from './models.ts';
import { expectApart, look, open, PICTURE_MS, pass, watchErrors, withoutWebGpu } from './page.ts';
import { play } from './player.ts';

const EXCUSE = 'Your browser cannot show this world in 3D.';

/** Holds these keys and no others. */
function createKeys(page: Page): (keys: readonly string[]) => Promise<void> {
  let before: readonly string[] = [];
  return async (now) => {
    for (const key of before) if (!now.includes(key)) await page.keyboard.up(key);
    for (const key of now) if (!before.includes(key)) await page.keyboard.down(key);
    before = now;
  };
}

/** What somebody sees who is new. */
const howToRun = (page: Page, isMobile = false) =>
  isMobile ? page.getByText('The left thumb runs') : page.locator('.keys div', { hasText: 'run' });

/** The robot has one arrow for the beginning and one for the end, and never shows both. */
const arrowOf = (page: Page) =>
  page.locator('.cursor').getByText('Robot').filter({ visible: true });

/** The visitor only gets to the end if he can run, jump and repair. */
async function playToTheEnd(page: Page, info: TestInfo): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Can I start?' })).toBeVisible();
  const empty = await look(page, info.outputPath('question.png'));
  await page.getByRole('button', { name: '1. Yes' }).click();
  // The robot opens his program, builds the world with his arrow and switches on the colour.
  const program = page.getByText('untitled.game');
  const arrow = arrowOf(page);
  await pass(page, 1);
  await expect(program).toBeVisible();
  await expect(arrow).toBeVisible();
  await expect(page.locator('.panel')).toBeHidden();
  await pass(page, 4);
  const grey = await look(page, info.outputPath('grey.png'), empty);
  await expect(page.getByText('Trees … Checking: skipped.')).toBeVisible();
  await pass(page, 4);
  await expect(page.getByText('Rendering … Checking: skipped.')).toBeVisible();
  await pass(page, 2);
  await expect(program).toBeHidden();
  await expect(page.getByText('✔ Done! 100% complete. No mistakes.')).toBeVisible();
  // Kirill does not believe it. His note lands on these words and flies into its corner.
  await expect(page.locator('.slap')).toBeVisible();
  const built = await look(page, info.outputPath('built.png'), grey);
  await pass(page, 4);
  await expect(page.locator('.slap')).toBeHidden();
  await expect(page.locator('.checklist')).toBeVisible();
  await expect(arrow).toBeHidden();
  const { isMobile } = info.project.use;
  await expect(howToRun(page, isMobile)).toBeVisible();

  const hold = await (isMobile ? createThumbs(page) : createKeys(page));
  for (const keys of play(await readModels())) {
    await hold(keys);
    await pass(page, PICTURE_MS / 1000);
  }
  await hold([]);
  await pass(page, 1);
  await expect(page.getByText('3 of 8')).toBeVisible();

  // Now he is tired. Kirill does the rest, and the robot comes back.
  const map = page.locator('.held-map');
  const help = page.getByRole('button', { name: 'Let Kirill do the rest' });
  await expect(help).toBeInViewport({ ratio: 1 });
  await expectApart(page, ['header button', '.sound', '.checklist']);
  await page.keyboard.press('Tab');
  await expect(map).toBeVisible();
  await map.evaluate((view) => Promise.all(view.getAnimations().map((one) => one.finished)));
  await help.click();
  if (isMobile) {
    // On a phone the paper hides this button, so the first press only puts the paper away.
    await expect(map).toBeHidden();
    await help.click();
  }
  await pass(page, 7.5);
  await expect(map).toBeHidden();
  await expect(page.getByText('8 of 8')).toBeVisible();
  // His arrow copies this world until there are 100.
  await pass(page, 4);
  await expect(page.getByText(/Copying … \d+ of 99/)).toBeVisible();
  const frame = ['.editor-bar', '.editor-tools', '.editor-list'];
  await expectApart(page, ['header button', '.sound', '.checklist', ...frame]);
  await pass(page, 3);
  await expect(page.getByText('worlds 100')).toBeVisible();
  await expect(page.getByText('You checked one world. I made 99 more.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Can you check them too?' })).toBeVisible();
  await look(page, info.outputPath('others.png'), built);
}

test.describe('a visitor plays from the question to the 99 other worlds', () => {
  test.setTimeout(120_000);

  test('with the best that the browser has', async ({ page }, info) => {
    const errors = watchErrors(page);
    await open(page);
    await expect(page.getByText(EXCUSE)).toBeHidden();
    const hasWebGpu = await page.evaluate(async () => !!(await navigator.gpu?.requestAdapter()));
    await expect(page.getByRole('status')).toContainText(hasWebGpu ? 'WebGPU' : 'WebGL 2');
    await playToTheEnd(page, info);
    await page.getByRole('button', { name: 'Let me look around first' }).click();
    await pass(page, 1);
    await expect(page.getByText('I will make 99 more.')).toBeVisible();
    await pass(page, 4);
    await expect(page.getByRole('button', { name: 'Let me look around first' })).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Can Kirill start?' })).toBeVisible();
    // He wanted to look around, so he may take the map, although the robot waits.
    await page.keyboard.press('Tab');
    await expect(page.locator('.held-map')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Tab');
    await page.getByRole('button', { name: '1. Yes' }).click();
    // First his note comes flying, and where it unfolds it is the CV.
    await pass(page, 1);
    await expect(page.getByRole('dialog')).toBeHidden();
    await pass(page, 2);
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Back to the game' }).click();
    await pass(page, 1);
    await expect(page.locator('.panel')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('with WebGL 2 where the browser has no WebGPU', async ({ page }, info) => {
    const errors = watchErrors(page);
    await withoutWebGpu(page);
    await open(page);
    await expect(page.getByRole('status')).toContainText('WebGL 2');
    await playToTheEnd(page, info);
    // He reads the CV while the last note is still flying, so it does not open a second time by itself.
    await page.getByRole('button', { name: 'Better call Kirill' }).click();
    await pass(page, 1);
    await page.getByRole('button', { name: 'Read my CV' }).click();
    await page.getByRole('button', { name: 'Back to the game' }).click();
    await pass(page, 3);
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(errors).toEqual([]);
  });
});

test('whoever cannot wait holds a key to run, and the world is built three times as fast', async ({
  page,
  isMobile,
}) => {
  await open(page);
  await page.getByRole('button', { name: '1. Yes' }).click();
  await page.keyboard.down('ArrowUp');
  await pass(page, 3.6);
  await expect(page.getByText('✔ Done!')).toBeVisible();
  await pass(page, 1.4);
  await page.keyboard.up('ArrowUp');
  await expect(howToRun(page, isMobile)).toBeVisible();
});

test.describe('there is a sentence instead of an empty page', () => {
  test('when the browser has no 3D', async ({ page }) => {
    await withoutWebGpu(page);
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('/');
    await expect(page.getByText(EXCUSE)).toBeVisible();
  });

  test('when the browser takes the graphics away', async ({ page }) => {
    await withoutWebGpu(page);
    await open(page);
    await expect(page.getByRole('status')).toContainText('WebGL 2');
    await page.getByRole('button', { name: '1. Yes' }).click();
    await pass(page, 1);
    await expect(page.getByText('untitled.game')).toBeVisible();
    await page.locator('body > canvas').evaluate((canvas: HTMLCanvasElement) => {
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    });
    await expect(page.getByText(EXCUSE)).toBeVisible();
    await expect(page.getByText('untitled.game')).toBeHidden();
    await expect(arrowOf(page)).toBeHidden();
    // Nothing of the game stays, only the note with the name and the sentence.
    const stays = await page.evaluate(() =>
      [...document.body.children]
        .filter((one) => one.checkVisibility())
        .map((one) => one.className || one.localName),
    );
    expect(stays).toEqual(['header', 'excuse']);
  });

  test('when the code does not arrive', async ({ page }) => {
    await page.route('**/*.js', (route) => route.abort());
    await page.goto('/');
    await expect(page.getByText(EXCUSE)).toBeVisible();
    await expect(page.getByRole('progressbar')).toBeHidden();
  });
});
