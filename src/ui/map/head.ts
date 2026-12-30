import { INK } from './crayons.ts';
import type { Runner } from './runner.ts';

const HAIR = '#7a4a26';
const SKIN = '#f6bd8f';
const HOODIE = '#3f86cc';
const BACKPACK = '#ffc21a';
const RED = '#e0452c';

/** Half of his head. Everything else is measured by it. */
const R = 10;
const SCALE = 1.05;
/** His feet stand at the spot, so his head is a little higher. */
const HIGH = 4;

type Shape = (pen: CanvasRenderingContext2D) => void;

const headShape: Shape = (pen) => pen.arc(0, 0, R, 0, Math.PI * 2);
const bodyShape: Shape = (pen) => {
  pen.moveTo(-9, 15);
  pen.quadraticCurveTo(-9.5, 6, 0, 6);
  pen.quadraticCurveTo(9.5, 6, 9, 15);
  pen.quadraticCurveTo(0, 17.5, -9, 15);
  pen.closePath();
};

/** A red tip on the ground shows where he goes. */
function drawTip(pen: CanvasRenderingContext2D, turn: number): void {
  pen.save();
  pen.rotate(Math.atan2(Math.cos(turn), Math.sin(turn)));
  pen.beginPath();
  pen.moveTo(24, 0);
  pen.lineTo(14.5, -7.5);
  pen.quadraticCurveTo(17, 0, 14.5, 7.5);
  pen.closePath();
  pen.lineJoin = 'round';
  pen.strokeStyle = '#fff';
  pen.lineWidth = 5;
  pen.stroke();
  pen.fillStyle = RED;
  pen.fill();
  pen.restore();
}

/** His face goes around his head like on a ball. */
function drawFace(pen: CanvasRenderingContext2D, turn: number): void {
  const [side, near] = [Math.sin(turn), Math.cos(turn)];
  if (near <= -0.55) return;
  pen.save();
  pen.beginPath();
  headShape(pen);
  pen.clip();
  pen.beginPath();
  pen.ellipse(side * 9.4, 2.6, 7.6 * Math.max(0.35, near * 0.3 + 0.7), 7.4, 0, 0, Math.PI * 2);
  pen.fillStyle = SKIN;
  pen.fill();
  pen.fillStyle = INK;
  for (const eye of [-0.42, 0.42]) {
    if (Math.cos(turn + eye) < 0.1) continue;
    pen.beginPath();
    pen.arc(Math.sin(turn + eye) * 8.6, 2.4, 1.45, 0, Math.PI * 2);
    pen.fill();
  }
  pen.restore();
  pen.beginPath();
  headShape(pen);
  pen.stroke();
}

/** The visitor on the map: his head on his shoulders, and the backpack behind it. */
export function drawHead(
  pen: CanvasRenderingContext2D,
  { spot: [x, y], turn, way, isRunning, seconds }: Runner,
  isCalm: boolean,
): void {
  const [side, near] = [Math.sin(turn), Math.cos(turn)];
  const packShape: Shape = () => pen.roundRect(-side * 9 - 5.6, 7.4, 11.2, 9, 2.8);
  pen.save();
  pen.translate(x, y - HIGH);
  pen.scale(SCALE, SCALE);
  drawTip(pen, turn);

  // When he waits he hops now and then, so that one finds him.
  const waits = Math.max(0, Math.sin(seconds * 2.4) - 0.6) * 7.5;
  const hop = isRunning ? Math.abs(Math.sin(way * 2.2)) * 2.4 : waits;
  if (!isCalm) {
    pen.translate(0, -hop);
    pen.rotate(isRunning ? Math.sin(way * 2.2) * 0.14 : 0);
  }

  // All of him has one white edge, like a sticker.
  pen.save();
  pen.strokeStyle = '#fff';
  pen.lineWidth = 6.5;
  pen.shadowColor = '#0007';
  pen.shadowBlur = 5;
  pen.shadowOffsetY = 2;
  for (const shape of [bodyShape, packShape, headShape]) {
    pen.beginPath();
    shape(pen);
    pen.stroke();
    pen.shadowColor = 'transparent';
  }
  pen.restore();

  pen.strokeStyle = INK;
  pen.lineWidth = 1.7;
  const paint = (shape: Shape, colour: string) => {
    pen.beginPath();
    shape(pen);
    pen.fillStyle = colour;
    pen.fill();
    pen.stroke();
  };
  if (near > 0) paint(packShape, BACKPACK);
  paint(bodyShape, HOODIE);
  if (near <= 0) paint(packShape, BACKPACK);
  paint(headShape, HAIR);
  drawFace(pen, turn);
  // One lock of his hair stands up.
  pen.beginPath();
  pen.moveTo(-2, 0.4 - R);
  pen.quadraticCurveTo(0, -R - 3.4, 4, -R - 2);
  pen.stroke();
  pen.restore();
}
