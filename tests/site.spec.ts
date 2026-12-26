import { expect, type Page, test } from '@playwright/test';

const MAX_DRAW_CALLS = 100;
const MAX_TRIANGLES = 300_000;
const EXCUSE = 'Your browser cannot show this world in 3D.';

const watchErrors = (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
};

const withoutWebGpu = (page: Page) =>
  page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { value: undefined });
  });

async function expectRunning(page: Page, picture: string): Promise<void> {
  const speed = page.getByRole('status');
  await expect(speed).toContainText('frames per second');
  const text = (await speed.textContent()) ?? '';
  const count = (what: string) => Number(new RegExp(`(\\d+) ${what}`).exec(text)?.[1]);
  expect(count('draw calls')).toBeGreaterThan(0);
  expect(count('draw calls')).toBeLessThanOrEqual(MAX_DRAW_CALLS);
  expect(count('triangles')).toBeLessThanOrEqual(MAX_TRIANGLES);

  const canvas = page.locator('canvas');
  const before = await canvas.screenshot();
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowUp');
  const after = await canvas.screenshot({ path: picture });
  expect(after.equals(before)).toBe(false);
}

test('the site opens and the visitor runs', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/?speed');
  await expect(page.getByRole('heading', { name: 'Can I start?' })).toBeVisible();
  await expect(page.getByText(EXCUSE)).toBeHidden();
  await expectRunning(page, info.outputPath('first-scene.png'));

  const hasWebGpu = await page.evaluate(async () => Boolean(await navigator.gpu?.requestAdapter()));
  await expect(page.getByRole('status')).toContainText(hasWebGpu ? 'WebGPU' : 'WebGL 2');
  expect(errors).toEqual([]);
});

test('a browser without WebGPU shows the same with WebGL 2', async ({ page }, info) => {
  const errors = watchErrors(page);
  await withoutWebGpu(page);
  await page.goto('/?speed');
  await expectRunning(page, info.outputPath('webgl.png'));
  await expect(page.getByRole('status')).toContainText('WebGL 2');
  expect(errors).toEqual([]);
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
    await page.goto('/?speed');
    await expect(page.getByRole('status')).toContainText('WebGL 2');
    await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    });
    await expect(page.getByText(EXCUSE)).toBeVisible();
  });

  test('when the code does not arrive', async ({ page }) => {
    await page.route('**/*.js', (route) => route.abort());
    await page.goto('/');
    await expect(page.getByText(EXCUSE)).toBeVisible();
  });
});
