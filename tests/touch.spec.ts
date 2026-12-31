import { expect, type Page, type TestInfo, test } from '@playwright/test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { standAt } from '../src/core/walk.ts';
import { createAlong } from '../src/scenes/along.ts';
import { PLACES } from '../src/scenes/places.ts';
import { lensBehind } from '../src/world/camera.ts';
import { heightAt, START } from '../src/world/map.ts';
import { createFingers, middleOf } from './fingers.ts';
import { changed, look, open, pass } from './page.ts';

// Without wind nothing but the visitor moves, so one sees that it is the finger that moves him.
test.use({ hasTouch: true, contextOptions: { reducedMotion: 'reduce' } });

/** One finger on the screen. */
async function createFinger(page: Page) {
  const touch = await createFingers(page);
  return {
    press: (x: number, y: number) => touch([{ id: 1, x, y }]),
    moveTo: (x: number, y: number) => touch([{ id: 1, x, y }]),
    letGo: () => touch([]),
  };
}

/** So high above the ground the finger in the middle of the hand is orange. */
const ORANGE_HIGH = 2.5;

/** Where one sees it from the start. The page cannot say that, so this looks through the camera of the game. */
async function findOrange(page: Page): Promise<{ x: number; y: number }> {
  const [width, height] = await page
    .locator('body > canvas')
    .evaluate(({ clientWidth, clientHeight }) => [clientWidth, clientHeight] as const);
  const camera = new PerspectiveCamera(lensBehind(width / height), width / height);
  const along = createAlong(camera, new EventTarget() as HTMLElement);
  along.look(standAt(START.x, START.z, { heightAt, obstacles: [] }));
  const { eye, target } = along.shot();
  camera.position.copy(eye);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  const { x, z } = PLACES.hand;
  const seen = new Vector3(x, heightAt(x, z) + ORANGE_HIGH, z).project(camera);
  return { x: ((1 + seen.x) / 2) * width, y: ((1 - seen.y) / 2) * height };
}

/** Pulls a finger up from here for a second, and says how much of the picture is different then. */
async function pullUp(page: Page, info: TestInfo, from: { x: number; y: number }): Promise<number> {
  const finger = await createFinger(page);
  const before = await look(page, info.outputPath('before.png'));
  const standing = await look(page, info.outputPath('standing.png'));
  expect(await changed(page, before, standing)).toBeLessThan(0.1);
  await finger.press(from.x, from.y);
  await finger.moveTo(from.x, from.y - 100);
  await pass(page, 1);
  await finger.letGo();
  return changed(page, standing, await look(page, info.outputPath('after.png')));
}

/** Until the camera stands still. */
async function start(page: Page): Promise<void> {
  await open(page);
  await page.getByRole('button', { name: '1. Yes' }).click();
  await pass(page, 20);
}

test.describe('on a computer with a touch screen', () => {
  // Its main pointer is the mouse. With `hasTouch` the browser would say that it is a finger, as on a tablet.
  test.use({ viewport: { width: 1280, height: 720 }, isMobile: false, hasTouch: false });

  test('a finger runs, even if it starts on the hint of the panel', async ({ page }, info) => {
    await start(page);
    await expect(page.locator('.stick')).toHaveCount(0);
    expect(await pullUp(page, info, await middleOf(page, '.panel .report'))).toBeGreaterThan(0.3);
  });
});

test.describe('on a phone', () => {
  // Wherever the camera may stand, a tall picture shows the hand from the start. A wide one only just does.
  test.use({ viewport: { width: 412, height: 839 }, isMobile: true });

  test('the left thumb runs with the stick, and everywhere else a finger only taps', async ({
    page,
  }, info) => {
    await start(page);
    expect(await pullUp(page, info, { x: 206, y: 500 })).toBeLessThan(0.1);
    const { x, y } = await middleOf(page, '.stick');
    // Nobody looks at his thumb, so it may come down beside the middle.
    expect(await pullUp(page, info, { x: x + 30, y: y + 20 })).toBeGreaterThan(0.3);
  });

  test('a finger presses on something orange and pulls until the hand is repaired', async ({
    page,
  }) => {
    await start(page);
    const { x, y } = await findOrange(page);
    const finger = await createFinger(page);
    await finger.press(x, y);
    await finger.moveTo(x, y + 100);
    // As long as it stays there he runs to the hand, pulls something orange off, falls over and takes the next one.
    await pass(page, 12);
    await finger.letGo();
    await expect(page.getByLabel('Count the fingers')).toBeChecked();
    await expect(page.getByText('1 of 8')).toBeVisible();
  });

  test('while the map is up a finger takes hold of nothing that lies behind it', async ({
    page,
  }, info) => {
    await start(page);
    const before = await look(page, info.outputPath('before.png'));
    const map = page.locator('.held-map');
    await page.keyboard.press('Tab');
    await expect(map).toBeVisible();
    const { x, y } = await findOrange(page);
    const finger = await createFinger(page);
    await finger.press(x, y);
    // As long as it stays there he would run to the hand and pull at it.
    await pass(page, 3);
    await finger.letGo();
    await page.keyboard.press('Escape');
    await expect(map).toBeHidden();
    const after = await look(page, info.outputPath('after.png'));
    expect(await changed(page, before, after)).toBeLessThan(0.1);
  });

  test('one tap on the folded note raises the map, and the one that puts it away is not for the game', async ({
    page,
  }) => {
    await start(page);
    const title = page.locator('.checklist summary');
    const list = page.locator('.checklist ul');
    const map = page.locator('.held-map');
    await title.tap();
    await expect(map).toBeInViewport({ ratio: 1 });
    await expect(list).toBeHidden();

    // Otherwise he would jump.
    await page.evaluate(() => {
      const hears = () => document.body.classList.add('has-heard');
      document.querySelector('canvas')?.addEventListener('pointerup', hears);
    });
    await page.touchscreen.tap(206, 500);
    await expect(map).toBeHidden();
    await expect(page.locator('.has-heard')).toHaveCount(0);
    await page.touchscreen.tap(206, 500);
    await expect(page.locator('.has-heard')).toHaveCount(1);
  });
});
