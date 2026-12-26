import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  type BufferGeometry,
  CanvasTexture,
  Color,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three/webgpu';
import { INK, PAPER } from './colours.ts';

const PIXELS = 256;
const LINE_HEIGHT = 1.25;
const PRINTED = 'system-ui, sans-serif';
/** So much of the width the letters may fill. */
const LETTERS = 0.92;

interface Sheet {
  readonly width: number;
  readonly height: number;
  /** How far the back is from the front. */
  readonly thick: number;
  readonly colour: number;
}

interface Line {
  readonly text: string;
  readonly size: number;
  readonly weight: number;
}

/** A sheet with words on it. */
type Paper = Mesh<BufferGeometry, MeshStandardMaterial>;

/** Both sides in one mesh, so that they cost only one draw call. */
function twoSides({ width, height, thick }: Sheet): BufferGeometry {
  const front = new PlaneGeometry(width, height);
  const back = front.clone().rotateY(Math.PI).translate(0, 0, -thick);
  const both = mergeGeometries([front, back]);
  front.dispose();
  back.dispose();
  return both;
}

/**
 * Writes lines of text on both sides of a sheet, because people come from everywhere.
 * The size of a letter is a part of the height of the sheet.
 */
function write(sheet: Sheet, lines: readonly Line[]): Paper {
  const { width, height, colour } = sheet;
  const canvas = document.createElement('canvas');
  canvas.width = width * PIXELS;
  canvas.height = height * PIXELS;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.fillStyle = new Color(colour).getStyle();
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = new Color(INK).getStyle();
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const all = lines.reduce((sum, { size }) => sum + size * LINE_HEIGHT, 0);
    let y = (1 - all) / 2;
    for (const { text, size, weight } of lines) {
      const middle = (y + (size * LINE_HEIGHT) / 2) * canvas.height;
      pen.font = `${weight} ${size * canvas.height}px ${PRINTED}`;
      pen.fillText(text, canvas.width / 2, middle, canvas.width * LETTERS);
      y += size * LINE_HEIGHT;
    }
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new Mesh(twoSides(sheet), new MeshStandardMaterial({ map, roughness: 0.9 }));
}

/** A board with a few words on both sides, all lines equally high. Its middle is the middle of the board, it looks along Z. */
export function createPlate(width: number, height: number, lines: readonly string[]): Paper {
  const size = 0.72 / lines.length;
  return write(
    { width, height, thick: 0.02, colour: PAPER },
    lines.map((text) => ({ text, size, weight: 700 })),
  );
}
