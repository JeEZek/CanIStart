import { expect, type Page, test } from '@playwright/test';
import { RUN_SPEED } from '../src/core/walk.ts';
import { open, pass, watchErrors } from './page.ts';

/** From the start it is so far to the place where the robot comes after him: over the edge and a little farther. */
const WAY = 16;
const RUNS_SECONDS = WAY / RUN_SPEED;
const LANDS_SECONDS = 1.8;

const question = (page: Page) => page.getByRole('heading', { name: 'Can I start here too?' });

/** He runs towards us until the robot comes after him. The question waits until the robot has landed. */
async function runAway(page: Page): Promise<void> {
  await page.keyboard.down('ArrowDown');
  await pass(page, RUNS_SECONDS);
  await expect(question(page)).toBeHidden();
  await pass(page, LANDS_SECONDS);
  await page.keyboard.up('ArrowDown');
  await expect(question(page)).toBeVisible();
}

test('the robot comes after whoever leaves the world, throws him back and breaks his promise', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await open(page);
  await page.getByRole('button', { name: '1. Yes' }).click();
  await pass(page, 18);
  for (const [answer, reply] of [
    ['Not yet, I am still checking', 'I will wait.'],
    ['No, and don’t ask again', 'I will never ask again.'],
  ] as const) {
    await runAway(page);
    await page.getByRole('button', { name: answer }).click();
    await pass(page, 1);
    await expect(page.getByText(reply)).toBeVisible();
    await pass(page, 1.5);
    await expect(question(page)).toBeHidden();
  }
  await runAway(page);
  await expect(page.getByText('I know, I promised.')).toBeVisible();
  expect(errors).toEqual([]);
});
