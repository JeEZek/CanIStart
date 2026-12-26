import { CanvasTexture } from 'three/webgpu';
import { dice } from '../dice.ts';

/**
 * The twigs on the cards of the trees: four brushes of needles, two in every row.
 * Red is how bright it is, green where something grows, blue which of its two colours a needle has.
 * Transparent pixels would lose their colour, so the picture is opaque and says in green what to cut out.
 */
const PIXELS = 512;
export const CELLS = 2;
/** Here the first cell is full from edge to edge. What stands inside of a crown takes its colour from this place. */
export const FULL = [0.5, 0.15] as const;
const NEEDLES_ON_TWIG = 130;

type Pen = CanvasRenderingContext2D;
type Roll = () => number;

const css = (bright: number, colour: number) =>
  `rgb(${Math.round(bright * 255)} 255 ${Math.round(colour * 255)})`;

/** Needles that fan out from the lower edge of their cell. Between their tips one sees through. */
function paintNeedles(pen: Pen, roll: Roll): void {
  pen.lineCap = 'round';
  for (let i = 0; i < NEEDLES_ON_TWIG; i++) {
    // The longest ones come first, the others lie on them.
    const over = i / NEEDLES_ON_TWIG;
    const angle = (roll() - 0.5) * 1.5;
    const end = (0.96 - over * 0.62) * (1 - Math.abs(angle) * 0.25) * (0.85 + roll() * 0.15);
    const long = 0.4 + roll() * 0.15;
    const at = (away: number) =>
      [0.5 + (roll() - 0.5) * 0.12 + Math.sin(angle) * away, Math.cos(angle) * away] as const;
    const root = at(Math.max(0, end - long));
    const tip = at(end);
    const colour = roll();
    // Inside of the tree it is dark, the tips catch the light.
    const shine = pen.createLinearGradient(...root, ...tip);
    shine.addColorStop(0, css(0.08, colour));
    shine.addColorStop(1, css(0.42 + roll() ** 2 * 0.58, colour));
    pen.strokeStyle = shine;
    pen.lineWidth = 0.016 + roll() * 0.012;
    pen.beginPath();
    pen.moveTo(...root);
    pen.lineTo(...tip);
    pen.stroke();
  }
}

export function paintTwigs(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PIXELS * CELLS;
  const pen = canvas.getContext('2d');
  if (pen) {
    const roll = dice(21);
    pen.fillStyle = 'rgb(110 0 128)';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    for (let cell = 0; cell < CELLS * CELLS; cell++) {
      const row = Math.floor(cell / CELLS);
      pen.setTransform(PIXELS, 0, 0, -PIXELS, (cell % CELLS) * PIXELS, (row + 1) * PIXELS);
      paintNeedles(pen, roll);
    }
  }
  const picture = new CanvasTexture(canvas);
  picture.anisotropy = 4;
  return picture;
}
