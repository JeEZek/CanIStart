import type { Page } from '@playwright/test';
import { REACH } from '../src/core/stick.ts';

interface Finger {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

/**
 * Fingers on the screen, several at once. The ones that Playwright has can only tap. The browser can only lift all of
 * them together, and an empty list does that.
 */
export async function createFingers(
  page: Page,
): Promise<(now: readonly Finger[]) => Promise<void>> {
  const screen = await page.context().newCDPSession(page);
  const body = await page.locator('body').elementHandle();
  let before = 0;
  return async (now) => {
    if (now.length === 0 && before === 0) return;
    const isMoving = now.length > 0 && now.length <= before;
    const type = now.length === 0 ? 'touchEnd' : 'touchStart';
    before = now.length;
    const touchPoints = [...now];
    await screen.send('Input.dispatchTouchEvent', {
      type: isMoving ? 'touchMove' : type,
      touchPoints,
    });
    // The page only hears of a moving finger with the next picture of the browser, and this one has a clock of its own.
    if (isMoving) await body?.waitForElementState('stable');
  };
}

/** The middle of a part of the page. */
export async function middleOf(page: Page, part: string): Promise<{ x: number; y: number }> {
  const box = await page.locator(part).boundingBox();
  if (!box) throw new Error(`${part} is missing`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Two thumbs that hold what a keyboard would hold: the left one pushes the stick, the right one is on the button. */
export async function createThumbs(
  page: Page,
): Promise<(keys: readonly string[]) => Promise<void>> {
  const touch = await createFingers(page);
  const [stick, button] = [await middleOf(page, '.stick'), await middleOf(page, '.space')];
  let before: readonly string[] = [];
  return async (keys) => {
    if (keys.join() === before.join()) return;
    const right = Number(keys.includes('ArrowRight')) - Number(keys.includes('ArrowLeft'));
    const down = Number(keys.includes('ArrowDown')) - Number(keys.includes('ArrowUp'));
    const presses = keys.includes('Space') ? [{ id: 2, ...button }] : [];
    const isLifted = before.includes('Space') && !keys.includes('Space');
    const isNew = isLifted || before.length === 0;
    before = keys;
    if (isLifted || keys.length === 0) await touch([]);
    if (keys.length === 0) return;
    // A thumb comes down in the middle of the stick, and then it pushes.
    if (isNew) await touch([{ id: 1, ...stick }, ...presses]);
    const pushed = { x: stick.x + right * REACH, y: stick.y + down * REACH };
    await touch([{ id: 1, ...pushed }, ...presses]);
  };
}
