import type { Page } from '@playwright/test';
import { REACH } from '../src/core/stick.ts';

interface Finger {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

/** Fingers on the screen, several at once. The ones that Playwright has can only tap. Whoever is not in the list lets go. */
export async function createFingers(
  page: Page,
): Promise<(now: readonly Finger[]) => Promise<void>> {
  const screen = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: readonly Finger[]) =>
    screen.send('Input.dispatchTouchEvent', { type, touchPoints: [...touchPoints] });
  let before: readonly Finger[] = [];
  return async (now) => {
    const stays = now.filter(({ id }) => before.some((one) => one.id === id));
    if (stays.length < before.length)
      await send(stays.length > 0 ? 'touchMove' : 'touchEnd', stays);
    if (now.length > stays.length) await send('touchStart', now);
    else if (now.length > 0) await send('touchMove', now);
    before = now;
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
  return (keys) => {
    const right = Number(keys.includes('ArrowRight')) - Number(keys.includes('ArrowLeft'));
    const down = Number(keys.includes('ArrowDown')) - Number(keys.includes('ArrowUp'));
    const isPushed = right !== 0 || down !== 0;
    return touch([
      ...(isPushed ? [{ id: 1, x: stick.x + right * REACH, y: stick.y + down * REACH }] : []),
      ...(keys.includes('Space') ? [{ id: 2, ...button }] : []),
    ]);
  };
}
