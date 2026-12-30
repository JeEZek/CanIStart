import { CRAYONS } from './crayons.ts';

/** The pens of Kirill. */
const GREEN = '#17833f';
const RED = '#c9391f';
/** So long is the line of a tick in a box of about 40. */
const TICK_LONG = 62;
const RAYS = 9;

/** The tick of a thick pen, drawn from its beginning. */
export function drawTick(
  pen: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  part: number,
): void {
  if (part <= 0) return;
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 40, size / 40);
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(-15, 1);
  pen.bezierCurveTo(-11, 4, -7, 9, -4, 14);
  pen.bezierCurveTo(1, 0, 9, -12, 21, -22);
  pen.setLineDash([TICK_LONG * part, 1000]);
  pen.strokeStyle = CRAYONS.white;
  pen.lineWidth = 15;
  pen.stroke();
  pen.strokeStyle = GREEN;
  pen.lineWidth = 8.4;
  pen.stroke();
  pen.restore();
}

/** Short lines that fly away from the middle: look here! */
export function drawBurst(
  pen: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  part: number,
): void {
  if (part <= 0 || part >= 1) return;
  const from = radius * (0.9 + part * 0.55);
  const to = from + radius * 0.5 * Math.sin(part * Math.PI);
  pen.save();
  pen.translate(x, y);
  pen.lineCap = 'round';
  pen.beginPath();
  for (let i = 0; i < RAYS; i++) {
    const angle = (i / RAYS) * Math.PI * 2 + 0.2;
    pen.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
    pen.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
  }
  pen.strokeStyle = CRAYONS.white;
  pen.lineWidth = radius * 0.24;
  pen.stroke();
  pen.strokeStyle = RED;
  pen.lineWidth = radius * 0.12;
  pen.stroke();
  pen.restore();
}
