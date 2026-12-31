import { expect, type Page, test } from '@playwright/test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { viewAngle } from '../src/core/angle.ts';
import { standAt } from '../src/core/walk.ts';
import { createAlong } from '../src/scenes/along.ts';
import { PLACES } from '../src/scenes/places.ts';
import { heightAt, START } from '../src/world/map.ts';
import { changed, look, open, pass } from './page.ts';

// Without wind nothing but the visitor moves, so one sees that it is the finger that moves him.
test.use({ hasTouch: true, contextOptions: { reducedMotion: 'reduce' } });

/** A finger on the screen. The one that Playwright has can only tap. */
async function createFinger(page: Page) {
  const fingers = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    fingers.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints as [] });
  return {
    press: (x: number, y: number) => touch('touchStart', [{ x, y }]),
    moveTo: (x: number, y: number) => touch('touchMove', [{ x, y }]),
    letGo: () => touch('touchEnd', []),
  };
}

/** So high above the ground the finger in the middle of the hand is orange. */
const ORANGE_HIGH = 2.5;

/** Where one sees it from the start. The page cannot say that, so this looks through the camera of the game. */
async function findOrange(page: Page): Promise<{ x: number; y: number }> {
  const [width, height] = await page
    .locator('body > canvas')
    .evaluate(({ clientWidth, clientHeight }) => [clientWidth, clientHeight] as const);
  const camera = new PerspectiveCamera(viewAngle(width / height), width / height);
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

test('a finger runs, even if it starts on the hint of the panel', async ({ page }, info) => {
  await open(page);
  await page.getByRole('button', { name: '1. Yes' }).tap();
  // The camera needs a few seconds until it stands still.
  await pass(page, 20);
  const hint = await page.getByText('to run. Space to jump.').boundingBox();
  if (!hint) throw new Error('the hint is missing');
  const x = hint.x + hint.width / 2;
  const y = hint.y + hint.height / 2;

  const finger = await createFinger(page);
  const before = await look(page, info.outputPath('before.png'));
  const standing = await look(page, info.outputPath('standing.png'));
  expect(await changed(page, before, standing)).toBeLessThan(0.1);
  await finger.press(x, y);
  await finger.moveTo(x, y - 100);
  await pass(page, 1);
  await finger.letGo();
  const after = await look(page, info.outputPath('after.png'));
  expect(await changed(page, standing, after)).toBeGreaterThan(0.3);
});

test.describe('on a phone', () => {
  // Wherever the camera may stand, a tall picture shows the hand from the start. A wide one only just does.
  test.use({ viewport: { width: 412, height: 839 }, isMobile: true });

  test('a finger presses on something orange and pulls until the hand is repaired', async ({
    page,
  }) => {
    await open(page);
    await page.getByRole('button', { name: '1. Yes' }).tap();
    await pass(page, 18);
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
    await open(page);
    await page.getByRole('button', { name: '1. Yes' }).tap();
    await pass(page, 20);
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

  test('a tap opens the folded note, the next one raises the map, and the title folds the note again', async ({
    page,
  }) => {
    await open(page);
    await page.getByRole('button', { name: '1. Yes' }).tap();
    await pass(page, 18);
    const title = page.locator('.checklist summary');
    const list = page.locator('.checklist ul');
    const map = page.locator('.held-map');
    await expect(list).toBeHidden();
    await title.tap();
    await expect(page.locator('.checklist kbd')).toHaveText('Tap');
    await list.tap();
    await expect(map).toBeInViewport({ ratio: 1 });

    // The tap that puts it away is not for the game, otherwise he would jump.
    await page.evaluate(() => {
      const hears = () => document.body.classList.add('has-heard');
      document.querySelector('canvas')?.addEventListener('pointerup', hears);
    });
    await page.touchscreen.tap(206, 500);
    await expect(map).toBeHidden();
    await expect(page.locator('.has-heard')).toHaveCount(0);
    await page.touchscreen.tap(206, 500);
    await expect(page.locator('.has-heard')).toHaveCount(1);
    await title.tap();
    await expect(list).toBeHidden();
  });
});
