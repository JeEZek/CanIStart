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
const LINE_HEIGHT = 1.25;
/** So much of the width the letters may fill, and how much a line that is too long may be pressed together. */
const FILLS = 0.9;
const PRESSED = 0.88;
const GREEN_PAINT = 0x1c4030;
/** A point of the picture without a letter, for everything that has no words on it. */
const EMPTY = 0.002;
/** Only a surface that looks so much to the front or to the back carries words. */
const FACES = 0.3;

export interface Line {
  readonly text: string;
  /** The size of a letter, as a part of the height of the sheet. */
  readonly size: number;
  readonly weight: number;
  readonly family: string;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

const paint = (colour: number): Node<'vec3'> => vec3(...new Color(colour).toArray());

/** The picture only says where paint is, not which colour it has, so that its edges stay clean. */
const letters = materialReference('map', 'texture') as unknown as Node<'vec4'>;
/** On paper one writes with ink. */
const isWood = showsWood.mul(100).min(1);
const darkPaint = mix(paint(INK), paint(GREEN_PAINT), isWood);
const withLetters = mix(woodColour, darkPaint, letters.r);

/** Writes one line and makes it smaller if it is too long. */
function writeLine(pen: CanvasRenderingContext2D, line: Line, y: number): void {
  const { width, height } = pen.canvas;
  const font = (size: number) => `${line.weight} ${size}px ${line.family}`;
  const room = width * FILLS;
  let size = line.size * height;
  pen.font = font(size);
  size *= Math.min(1, room / PRESSED / pen.measureText(line.text).width);
  pen.font = font(size);
  pen.fillText(line.text, width / 2, y * height, room);
}

/** Boards, notes and bubbles: carved pieces with these lines on them. */
export function createLettered({ width, height }: Size, lines: readonly Line[]) {
  const canvas = document.createElement('canvas');
  canvas.width = width * PIXELS;
  canvas.height = height * PIXELS;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = '#fff';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const all = lines.reduce((sum, { size }) => sum + size * LINE_HEIGHT, 0);
    let y = (1 - all) / 2;
    for (const line of lines) {
      writeLine(pen, line, y + (line.size * LINE_HEIGHT) / 2);
      y += line.size * LINE_HEIGHT;
    }
  }
  const map = new CanvasTexture(canvas);
  map.anisotropy = 8;
  const material = new MeshStandardNodeMaterial({ map });
  material.colorNode = withLetters;
  material.roughnessNode = woodRoughness;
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
