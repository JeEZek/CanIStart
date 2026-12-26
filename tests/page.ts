import { expect, type Page } from '@playwright/test';

const MAX_DRAW_CALLS = 100;
const MAX_TRIANGLES = 300_000;
/** The game draws at least ten pictures a second, a longer pause would slow it down. */
const PICTURE_MS = 100;

/** Three.js says this wherever a browser has no WebGPU. It is not a mistake. */
const IS_WEBGL = 'WebGPU is not available';

/** Errors and everything that Three.js complains about. */
export const watchErrors = (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    const text = message.text();
    const isComplaint = text.startsWith('THREE.') && !text.includes(IS_WEBGL);
    if (message.type() === 'error' || isComplaint) errors.push(text);
  });
  return errors;
};

export const withoutWebGpu = (page: Page) =>
  page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { value: undefined });
  });

/**
 * Without a graphics card one picture takes half a second, and nobody looks at most of them.
 * So WebGL only draws the pictures that `look` wants. Everything is counted anyway.
 */
const drawOnlyWhatIsLookedAt = (page: Page) =>
  page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const isLookedAt = () => document.body.classList.contains('is-looked-at');
    const { drawArrays, drawElements, drawArraysInstanced, drawElementsInstanced } = gl;
    gl.drawArrays = function (...all) {
      if (isLookedAt()) drawArrays.apply(this, all);
    };
    gl.drawElements = function (...all) {
      if (isLookedAt()) drawElements.apply(this, all);
    };
    gl.drawArraysInstanced = function (...all) {
      if (isLookedAt()) drawArraysInstanced.apply(this, all);
    };
    gl.drawElementsInstanced = function (...all) {
      if (isLookedAt()) drawElementsInstanced.apply(this, all);
    };
  });

/** Opens the site with a clock that only goes on when the test says so. The game is the same every time. */
export async function open(page: Page): Promise<void> {
  await drawOnlyWhatIsLookedAt(page);
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.goto('/?speed');
  await expect(page.getByRole('status')).toBeAttached();
  await pass(page, 1);
}

/** Lets the time pass and looks at every number that the speedometer shows. */
export async function pass(page: Page, seconds: number): Promise<void> {
  const speed = page.getByRole('status');
  for (let ms = 0; ms < seconds * 1000; ms += PICTURE_MS) {
    await page.clock.fastForward(PICTURE_MS);
    const text = await speed.innerText();
    if (!text) continue;
    const [, calls, triangles] = /, (\d+) draw calls, (\d+) triangles/.exec(text) ?? [];
    expect(Number(calls)).toBeLessThanOrEqual(MAX_DRAW_CALLS);
    expect(Number(triangles)).toBeLessThanOrEqual(MAX_TRIANGLES);
  }
}

/** Takes a picture and compares it with the one before. */
export async function look(page: Page, path: string, before?: Buffer): Promise<Buffer> {
  await page.evaluate(() => document.body.classList.add('is-looked-at'));
  await pass(page, PICTURE_MS / 1000);
  await page.evaluate(() => document.body.classList.remove('is-looked-at'));
  const picture = await page.locator('canvas').screenshot({ path, animations: 'disabled' });
  if (before) expect(picture.equals(before)).toBe(false);
  return picture;
}
