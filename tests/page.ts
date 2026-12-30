import { expect, type Page } from '@playwright/test';

const MAX_DRAW_CALLS = 100;
const MAX_TRIANGLES = 300_000;
/** The game draws at least ten pictures a second, a longer pause would slow it down. */
export const PICTURE_MS = 100;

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
 * So WebGL only clears, draws and copies for the pictures that `look` wants. Everything is counted anyway.
 */
const drawOnlyWhatIsLookedAt = (page: Page) =>
  page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const isLookedAt = () => document.body.classList.contains('is-looked-at');
    const { drawArrays, drawElements, drawArraysInstanced, drawElementsInstanced } = gl;
    const { clearBufferfv, clearBufferfi, blitFramebuffer } = gl;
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
    gl.clearBufferfv = function (...all) {
      if (isLookedAt()) clearBufferfv.apply(this, all);
    };
    gl.clearBufferfi = function (...all) {
      if (isLookedAt()) clearBufferfi.apply(this, all);
    };
    gl.blitFramebuffer = function (...all) {
      if (isLookedAt()) blitFramebuffer.apply(this, all);
    };
  });

/** The clock of a test stands still while the graphics card draws, so nobody can measure it. Here it is always quick enough. */
const drawAtOnce = (page: Page) =>
  page.addInitScript(() => {
    if ('GPUQueue' in globalThis) GPUQueue.prototype.onSubmittedWorkDone = async () => undefined;
    const gl = WebGL2RenderingContext.prototype;
    gl.getSyncParameter = () => gl.SIGNALED;
  });

/** Opens the site with a clock that only goes on when the test says so. The game is the same every time. */
export async function open(page: Page, address = '/?speed'): Promise<void> {
  await drawOnlyWhatIsLookedAt(page);
  await drawAtOnce(page);
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.goto(address);
  // Behind the curtain the play is rehearsed. That needs a few pictures, and nobody knows how many.
  await expect(async () => {
    await page.clock.fastForward(PICTURE_MS);
    await expect(page.locator('.is-open')).toBeAttached({ timeout: 50 });
  }).toPass({ intervals: [20] });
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

/** None of these parts of the page lies on another one. */
export async function expectApart(page: Page, parts: readonly string[]): Promise<void> {
  const boxes = await Promise.all(
    parts.map(async (part) => {
      const box = await page.locator(part).filter({ visible: true }).boundingBox();
      if (!box) throw new Error(`${part} is missing`);
      return { ...box, part };
    }),
  );
  const pairs = boxes.flatMap((one, i) => boxes.slice(i + 1).map((other) => [one, other] as const));
  const touching = pairs.filter(
    ([one, other]) =>
      one.x < other.x + other.width &&
      other.x < one.x + one.width &&
      one.y < other.y + other.height &&
      other.y < one.y + one.height,
  );
  expect(touching.map(([one, other]) => `${one.part} on ${other.part}`)).toEqual([]);
}

/** Takes a picture and compares it with the one before. */
export async function look(page: Page, path: string, before?: Buffer): Promise<Buffer> {
  await page.evaluate(() => document.body.classList.add('is-looked-at'));
  await pass(page, PICTURE_MS / 1000);
  await page.evaluate(() => document.body.classList.remove('is-looked-at'));
  const picture = await page.locator('body > canvas').screenshot({ path, animations: 'disabled' });
  if (before) expect(picture.equals(before)).toBe(false);
  return picture;
}

/** How much of the picture is different, from 0 to 1. Rain and animals change a little of it all the time. */
export const changed = (page: Page, before: Buffer, after: Buffer): Promise<number> =>
  page.evaluate(
    async (pictures) => {
      const read = async (picture: string) => {
        const file = await fetch(`data:image/png;base64,${picture}`);
        const image = await createImageBitmap(await file.blob());
        const pen = new OffscreenCanvas(image.width, image.height).getContext('2d');
        if (!pen) throw new Error('no canvas');
        pen.drawImage(image, 0, 0);
        return new Uint32Array(pen.getImageData(0, 0, image.width, image.height).data.buffer);
      };
      const [one, other] = await Promise.all(pictures.map(read));
      if (!one || !other) throw new Error('no pictures');
      return one.reduce((sum, pixel, i) => sum + Number(pixel !== other[i]), 0) / one.length;
    },
    [before.toString('base64'), after.toString('base64')],
  );
