import { drawTick } from './marks.ts';
import type { Spot } from './plan.ts';
import { type Sticker, stick } from './stickers.ts';

const SIZE = 44;

interface Place {
  readonly spot: Spot;
  /** Nobody sticks it on straight. */
  readonly turn: number;
}

/** One sticker on the map. What is repaired has its colours and a tick. */
export function drawTask(
  pen: CanvasRenderingContext2D,
  sticker: Sticker,
  { spot: [x, y], turn }: Place,
  isDone: boolean,
): void {
  pen.save();
  pen.translate(x, y);
  pen.save();
  pen.rotate(turn);
  stick(pen, sticker, SIZE, isDone);
  pen.restore();
  // He mostly stands below it, so the tick is a little higher. Otherwise his head would hide it.
  if (isDone) drawTick(pen, SIZE * 0.27, SIZE * 0.02, SIZE * 0.7);
  pen.restore();
}
