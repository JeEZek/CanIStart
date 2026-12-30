import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Mesh,
  MeshStandardNodeMaterial,
  SRGBColorSpace,
} from 'three/webgpu';
import { dice } from './dice.ts';

/** Everything that one needs for a world, from the top of the tower to below. */
const CARTONS = [
  { words: ['TREES', '×400'], size: [1.02, 0.74, 0.8], aside: 0, turn: 0.1 },
  { words: ['HOUSES'], size: [1.26, 0.6, 0.86], aside: 0.09, turn: -0.12 },
  { words: ['SKY', '(fragile)'], size: [0.98, 0.86, 0.82], aside: -0.1, turn: 0.17 },
  { words: ['FISH', '(keep wet)'], size: [1.2, 0.66, 0.84], aside: 0.06, turn: -0.06 },
  { words: ['1 SUN'], size: [1.05, 0.8, 0.8], aside: -0.05, turn: 0.12 },
  { words: ['SPARE', 'FINGERS'], size: [1.22, 0.8, 0.86], aside: 0.08, turn: -0.2 },
] as const;
/** All cartons again and again. Nobody sees where it ends. */
const STOREYS = 9;

/** One picture for all of them: their fronts, then a plain side and a lid. */
const PIXELS = 384;
const COLUMNS = 4;
const ROWS = 2;
const PLAIN = CARTONS.length;
const LID = PLAIN + 1;
const MARKER = '"Marker Felt", "Bradley Hand", "Comic Sans MS", cursive';
const TAPE = 0.085;

type Pen = CanvasRenderingContext2D;

/** Brown cardboard: the faint waves of the paper inside, fibres, and dark edges. */
function drawCardboard(pen: Pen, roll: () => number): void {
  pen.fillStyle = '#b39a79';
  pen.fillRect(0, 0, PIXELS, PIXELS);
  for (let row = 0; row < PIXELS; row += 6) {
    pen.fillStyle = `rgba(70,40,10,${0.02 + roll() * 0.03})`;
    pen.fillRect(0, row, PIXELS, 3);
  }
  for (let i = 0; i < 900; i++) {
    const strong = roll() * 0.16;
    pen.strokeStyle = roll() > 0.5 ? `rgba(255,232,196,${strong})` : `rgba(70,42,16,${strong})`;
    pen.lineWidth = 0.6 + roll();
    const [from, high] = [roll() * PIXELS, roll() * PIXELS];
    pen.beginPath();
    pen.moveTo(from, high);
    pen.lineTo(from + 4 + roll() * 16, high + (roll() - 0.5) * 3);
    pen.stroke();
  }
  pen.strokeStyle = 'rgba(60,34,10,.4)';
  pen.lineWidth = 5;
  pen.strokeRect(0, 0, PIXELS, PIXELS);
}

/** A strip of tape down from the upper edge. */
function drawTape(pen: Pen, long: number): void {
  pen.fillStyle = 'rgba(226,190,132,.92)';
  pen.fillRect((PIXELS * (1 - TAPE)) / 2, 0, PIXELS * TAPE, long);
  pen.fillStyle = 'rgba(255,246,220,.35)';
  pen.fillRect(PIXELS / 2 - 3, 0, 6, long);
}

/** Written by hand with a thick marker. What stands in brackets is small. */
function drawWords(pen: Pen, words: readonly string[]): void {
  pen.fillStyle = 'rgba(28,17,8,.92)';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const first = words.length === 1 ? 0.58 : 0.43;
  words.forEach((word, i) => {
    pen.save();
    pen.translate(PIXELS / 2, PIXELS * (first + i * 0.29));
    pen.rotate(-0.04 + i * 0.03);
    pen.font = `700 ${PIXELS * (word.startsWith('(') ? 0.15 : 0.27)}px ${MARKER}`;
    pen.fillText(word, 0, 0, PIXELS * 0.86);
    pen.restore();
  });
}

function drawAll(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = PIXELS * COLUMNS;
  canvas.height = PIXELS * ROWS;
  const pen = canvas.getContext('2d');
  for (let i = 0; pen && i <= LID; i++) {
    pen.setTransform(1, 0, 0, 1, (i % COLUMNS) * PIXELS, Math.floor(i / COLUMNS) * PIXELS);
    drawCardboard(pen, dice(i + 3));
    const { words } = CARTONS[i] ?? {};
    if (words || i === LID) drawTape(pen, words ? PIXELS * 0.2 : PIXELS);
    if (words) drawWords(pen, words);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** Shows one part of the picture on this side of a box. */
function layPicture(box: BufferGeometry, side: number, picture: number): void {
  const uv = box.getAttribute('uv');
  const [column, row] = [picture % COLUMNS, Math.floor(picture / COLUMNS)];
  for (let i = side * 4; i < side * 4 + 4; i++)
    uv.setXY(i, (column + uv.getX(i)) / COLUMNS, 1 - (row + 1 - uv.getY(i)) / ROWS);
}

/** A crooked tower of cartons. Its top is the zero point, and it goes down as far as anybody can see. */
export function createTower(): Mesh {
  let top = 0;
  const boxes = Array.from({ length: STOREYS }, () => CARTONS).flatMap((storey) =>
    storey.map(({ size: [wide, high, deep], aside, turn }, i) => {
      const box = new BoxGeometry(wide, high, deep);
      // Right, left, top, bottom, front, back.
      [PLAIN, PLAIN, LID, PLAIN, i, PLAIN].forEach((picture, side) => {
        layPicture(box, side, picture);
      });
      box.rotateY(turn).translate(aside, top - high / 2, 0);
      top -= high;
      return box;
    }),
  );
  const material = new MeshStandardNodeMaterial({ map: drawAll(), roughness: 0.92 });
  const tower = new Mesh(mergeGeometries(boxes), material);
  tower.castShadow = tower.receiveShadow = true;
  tower.frustumCulled = false;
  return tower;
}
