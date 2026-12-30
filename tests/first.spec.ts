import { expect, test } from '@playwright/test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { viewAngle } from '../src/core/angle.ts';
import { firstShot } from '../src/scenes/opening.ts';
import { FLOOR, ROBOT } from '../src/world/map.ts';
import { expectApart, open, pass } from './page.ts';

const SCREENS = [
  [1440, 800],
  [1280, 620],
  [768, 1024],
  [390, 844],
  [375, 667],
  [844, 390],
] as const;
/** So high the robot is with his helmet, in meters. */
const HIGH = 1.2;

/** Where one sees his helmet and his feet, in pixels from the upper edge. The page cannot say that. */
function findRobot(width: number, height: number): number[] {
  const camera = new PerspectiveCamera(viewAngle(width / height), width / height);
  const { eye, target } = firstShot(camera.aspect);
  camera.position.copy(eye);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  return [HIGH, 0].map((up) => {
    const { y } = new Vector3(ROBOT.x, FLOOR + up, ROBOT.z).project(camera);
    return ((1 - y) / 2) * height;
  });
}

test('on every screen the robot stands above his list, and all answers can be seen', async ({
  page,
}) => {
  await open(page);
  const waiting = page.locator('.panel .now span');
  for (const [width, height] of SCREENS) {
    await page.setViewportSize({ width, height });
    await pass(page, 1);
    const panel = await page.locator('.panel').boundingBox();
    const [helmet, feet] = findRobot(width, height);
    expect(helmet, `${width} x ${height}`).toBeGreaterThan(0);
    expect(feet, `${width} x ${height}`).toBeLessThan(panel?.y ?? 0);
    for (const part of [...(await page.locator('.answer').all()), ...(await waiting.all())])
      await expect(part).toBeInViewport({ ratio: 1 });
    // What he waits for and how long stand in one line.
    const [text, time] = await Promise.all(
      [waiting.first(), waiting.last()].map((one) => one.boundingBox()),
    );
    expect(text?.height).toBe(time?.height);
    await expectApart(page, ['header button', '.sound', '.panel']);
  }
});
