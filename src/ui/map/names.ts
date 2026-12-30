import { INK, PAPER } from './crayons.ts';
import { HAND } from './paper.ts';
import type { Spot } from './plan.ts';

const SIZE = 10.4;
const LINE = SIZE * 0.98;

export function setHand(pen: CanvasRenderingContext2D, size: number): void {
  pen.font = `700 ${size}px ${HAND}`;
}

/** Cuts a name into two lines that are about equally long. */
export function cutName(text: string): readonly string[] {
  const words = text.split(' ');
  if (words.length < 2) return [text];
  const lengths = words.map((_, i) => {
    const [one, two] = [words.slice(0, i), words.slice(i)].map((part) => part.join(' ').length);
    return Math.max(one ?? 0, two ?? 0);
  });
  const best = lengths.indexOf(Math.min(...lengths.slice(1)), 1);
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

/** Small handwriting with a paper edge, so that one can read it on the drawing. The spot is the middle of its last line. */
export function writeName(pen: CanvasRenderingContext2D, text: string, [x, y]: Spot): void {
  setHand(pen, SIZE);
  pen.textAlign = 'center';
  pen.lineJoin = 'round';
  pen.strokeStyle = PAPER;
  pen.lineWidth = SIZE * 0.36;
  pen.fillStyle = INK;
  const lines = cutName(text);
  const top = y - (lines.length - 1) * LINE;
  lines.forEach((line, i) => {
    pen.strokeText(line, x, top + i * LINE);
  });
  lines.forEach((line, i) => {
    pen.fillText(line, x, top + i * LINE);
  });
}
