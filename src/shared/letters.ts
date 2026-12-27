import { materialReference, mix, vec3 } from 'three/tsl';
import {
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  MeshStandardNodeMaterial,
  type Node,
} from 'three/webgpu';
import { INK } from './colours.ts';
import { showsWood, woodColour, woodRoughness } from './wood.ts';

const PIXELS = 256;
/** How high a line is, compared with its letters. */
export const LINE_HEIGHT = 1.25;
/** So much of the width the letters may fill, and how much a line that is too long may be pressed together. */
const FILLS = 0.9;
const PRESSED = 0.75;
const RED_PAINT = 0xd23318;
const GREEN_PAINT = 0x1c4030;
const GOLD = 0xf2c25e;
/** Paint is thick, so it throws a small shadow on the wood, away from the sun. */
const SHADOW = { away: 0.035, blur: 0.06, dark: 0.45 };
/** A point of the picture without a letter, for everything that has no words on it. */
const EMPTY = 0.002;
/** Only a surface that looks so much to the front or to the back carries words. */
const FACES = 0.3;

/**
 * The picture only says where paint is, not which colour it has, so that its edges stay clean:
 * red is the red paint, green the dark one, blue the shadow.
 */
const RED = '#f00';
const DARK = '#0f0';
const SHADE = '#00f';

export interface Line {
  readonly text: string;
  /** The size of a letter, as a part of the height of the sheet. */
  readonly size: number;
  readonly weight: number;
  readonly family: string;
  readonly isRed?: boolean;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

const paint = (colour: number): Node<'vec3'> => vec3(...new Color(colour).toArray());

const letters = materialReference('map', 'texture') as unknown as Node<'vec4'>;
/** On paper one writes with ink, and ink is flat. */
const isWood = showsWood.mul(100).min(1);
const onWood = woodColour.mul(letters.b.mul(isWood).mul(SHADOW.dark).oneMinus());
/** The colour of a surface with its letters. On paper they have the colour of the ink. */
const withLetters = (ink: number): Node<'vec3'> => {
  const darkPaint = mix(paint(ink), paint(GREEN_PAINT), isWood);
  return mix(mix(onWood, paint(RED_PAINT), letters.r), darkPaint, letters.g);
};
export const letteredColour = withLetters(INK);

const fontOf = ({ weight, family }: Line, size: number) => `${weight} ${size}px ${family}`;

/** How much smaller a line must be to have room. */
function fit(pen: CanvasRenderingContext2D, line: Line): number {
  const { width, height } = pen.canvas;
  pen.font = fontOf(line, line.size * height);
  return Math.min(1, (width * FILLS) / PRESSED / pen.measureText(line.text).width);
}

function writeLine(pen: CanvasRenderingContext2D, line: Line, size: number, y: number): void {
  const { width } = pen.canvas;
  pen.font = fontOf(line, size);
  pen.fillStyle = line.isRed ? RED : DARK;
  pen.shadowColor = SHADE;
  pen.shadowBlur = size * SHADOW.blur;
  pen.shadowOffsetX = pen.shadowOffsetY = size * SHADOW.away;
  pen.fillText(line.text, width / 2, y, width * FILLS);
}

/** Writes the lines one below the other. Lines of the same size stay equal, also when one of them is too long. */
function writeLines(pen: CanvasRenderingContext2D, lines: readonly Line[]): void {
  const { height } = pen.canvas;
  const all = lines.reduce((sum, { size }) => sum + size * LINE_HEIGHT, 0);
  let y = (1 - all) / 2;
  for (const line of lines) {
    const equal = lines.filter(({ size }) => size === line.size);
    const smaller = Math.min(...equal.map((one) => fit(pen, one)));
    const high = line.size * LINE_HEIGHT;
    writeLine(pen, line, line.size * smaller * height, (y + high / 2) * height);
    y += high;
  }
}

/** Boards, notes and bubbles: carved pieces with these lines on them. */
export function createLettered({ width, height }: Size, lines: readonly Line[], ink = INK) {
  const canvas = document.createElement('canvas');
  canvas.width = width * PIXELS;
  canvas.height = height * PIXELS;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.globalCompositeOperation = 'lighter';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    writeLines(pen, lines);
  }
  const map = new CanvasTexture(canvas);
  map.anisotropy = 8;
  const material = new MeshStandardNodeMaterial({ map });
  material.colorNode = ink === INK ? letteredColour : withLetters(ink);
  material.roughnessNode = woodRoughness;
  return material;
}

/** The same on a plate of metal. All its letters are of gold. */
export function createEngraved(size: Size, lines: readonly Line[]) {
  const material = createLettered(size, lines);
  material.colorNode = mix(woodColour, paint(GOLD), letters.g);
  return material;
}

/** Says where the words lie on a shape: on its front and, the right way round, on its back. */
export function layLetters(shape: BufferGeometry, { width, height }: Size): BufferGeometry {
  const place = shape.getAttribute('position');
  const normal = shape.getAttribute('normal');
  const at = new Float32Array(place.count * 2).fill(EMPTY);
  for (let i = 0; i < place.count; i++) {
    const front = normal.getZ(i);
    if (Math.abs(front) < FACES) continue;
    at[i * 2] = 0.5 + (Math.sign(front) * place.getX(i)) / width;
    at[i * 2 + 1] = 0.5 + place.getY(i) / height;
  }
  return shape.setAttribute('uv', new BufferAttribute(at, 2));
}

/** The same for a shape that carries no words. */
export function leaveEmpty(shape: BufferGeometry): BufferGeometry {
  const at = new Float32Array(shape.getAttribute('position').count * 2).fill(EMPTY);
  return shape.setAttribute('uv', new BufferAttribute(at, 2));
}
