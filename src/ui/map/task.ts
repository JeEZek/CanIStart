import { moveOf } from './life.ts';
import { drawBurst, drawTick } from './marks.ts';
import type { Spot } from './plan.ts';
import { type Sticker, stick } from './stickers.ts';
import { joyAt } from './ticks.ts';

const SIZE = 44;

interface Place {
  readonly name: string;
  readonly spot: Spot;
  /** Nobody sticks it on straight. */
  readonly turn: number;
}

/**
 * One sticker with everything that happens to it: it leaps, gets its colours and its tick, and then it lives.
 * `age` is the time since its tick. For whoever wants less motion it only gets its colours and its tick.
 */
export function drawTask(
  pen: CanvasRenderingContext2D,
  sticker: Sticker,
  { name, spot: [x, y], turn }: Place,
  age: number,
  isCalm: boolean,
): void {
  const { colour, tick, ...leap } = joyAt(age);
  const { lift, size, burst } = isCalm ? { lift: 0, size: 1, burst: 0 } : leap;
  drawBurst(pen, x, y, SIZE * 0.54, burst);
  pen.save();
  pen.translate(x, y - lift * SIZE);
  pen.save();
  pen.rotate(turn);
  stick(pen, sticker, size * SIZE, colour, moveOf(name, isCalm ? -1 : age));
  pen.restore();
  // He mostly stands below it, so the tick is a little higher. Otherwise his head would hide it.
  drawTick(pen, SIZE * 0.27, SIZE * 0.02, SIZE * 0.7, tick);
  pen.restore();
}
