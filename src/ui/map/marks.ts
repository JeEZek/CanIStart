import { CRAYONS } from './crayons.ts';

const GREEN = '#17833f';

/** The tick of a thick pen. */
export function drawTick(pen: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 40, size / 40);
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(-15, 1);
  pen.bezierCurveTo(-11, 4, -7, 9, -4, 14);
  pen.bezierCurveTo(1, 0, 9, -12, 21, -22);
  pen.strokeStyle = CRAYONS.white;
  pen.lineWidth = 15;
  pen.stroke();
  pen.strokeStyle = GREEN;
  pen.lineWidth = 8.4;
  pen.stroke();
  pen.restore();
}
