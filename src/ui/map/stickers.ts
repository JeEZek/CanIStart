import { CRAYONS } from './crayons.ts';
import type { Move } from './life.ts';
import { mix, part } from './motion.ts';
import { blank, toCanvas } from './paper.ts';
import { THINGS } from './things.ts';

/** A drawing is 100 wide, around it there is room for its white edge. */
const BOX = 128;
const PIXELS = 512;
const EDGE = 9;
/** So much of its colour one sees before somebody has coloured it. */
const GUESS = 0.42;

/** What has to be checked, cut out of white paper. */
export interface Sticker {
  /** Only a pencil has been here. */
  readonly pencil: HTMLCanvasElement;
  readonly crayon: HTMLCanvasElement;
}

/** The same drawing before somebody has coloured it: grey lines, and one only guesses the colours. */
function uncolour(drawing: HTMLCanvasElement): HTMLCanvasElement {
  const pen = blank(PIXELS, PIXELS);
  pen.drawImage(drawing, 0, 0);
  const picture = pen.getImageData(0, 0, PIXELS, PIXELS);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    const [r = 0, g = 0, b = 0] = [data[i], data[i + 1], data[i + 2]];
    const isLine = part((r * 0.3 + g * 0.59 + b * 0.11) / 255, 0.4, 0.24);
    data[i] = mix(mix(255, r, GUESS), 92, isLine);
    data[i + 1] = mix(mix(249, g, GUESS), 88, isLine);
    data[i + 2] = mix(mix(232, b, GUESS), 80, isLine);
  }
  pen.putImageData(picture, 0, 0);
  return pen.canvas;
}

/** Cuts it out with a white edge. */
function cutOut(drawing: HTMLCanvasElement): HTMLCanvasElement {
  const pen = blank(PIXELS, PIXELS);
  const far = (EDGE / BOX) * PIXELS;
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    pen.drawImage(drawing, Math.cos(angle) * far, Math.sin(angle) * far);
  }
  pen.globalCompositeOperation = 'source-in';
  pen.fillStyle = CRAYONS.white;
  pen.fillRect(0, 0, PIXELS, PIXELS);
  pen.globalCompositeOperation = 'source-over';
  pen.drawImage(drawing, 0, 0);
  return pen.canvas;
}

export async function cutSticker(name: string): Promise<Sticker> {
  const inside = `<g transform="translate(${BOX / 2} ${BOX / 2})">${THINGS[name]?.() ?? ''}</g>`;
  const drawing = await toCanvas(inside, [BOX, BOX], PIXELS / BOX);
  return { pencil: cutOut(uncolour(drawing)), crayon: cutOut(drawing) };
}

/** Sticks it on where the pen is. `colour` says how much of it is coloured, from the left. */
export function stick(
  pen: CanvasRenderingContext2D,
  { pencil, crayon }: Sticker,
  size: number,
  colour: number,
  { right, down, turn, isMirrored }: Move,
): void {
  const wide = (size * BOX) / 100;
  const from = -wide / 2;
  if (colour < 1) pen.drawImage(pencil, from, from, wide, wide);
  if (colour <= 0) return;
  pen.save();
  pen.translate(right * size, down * size);
  pen.rotate(turn);
  if (isMirrored) pen.scale(-1, 1);
  if (colour < 1) {
    // The crayon goes over it from corner to corner.
    const reach = from + wide * 1.5 * colour;
    pen.beginPath();
    pen.moveTo(from, from);
    pen.lineTo(reach, from);
    pen.lineTo(reach - wide * 0.5, from + wide);
    pen.lineTo(from, from + wide);
    pen.clip();
  }
  pen.drawImage(crayon, from, from, wide, wide);
  pen.restore();
}
