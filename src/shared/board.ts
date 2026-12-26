import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three/webgpu';
import { INK, PAPER, YELLOW } from './colours.ts';
import { pop } from './pop.ts';
import { createMatch, layRow } from './sticks.ts';
import { SIGNATURE } from './texts.ts';
import { buildWood } from './wood.ts';

const PIXELS = 256;
const LINE_HEIGHT = 1.25;
/** So much of the width the letters may fill. */
const LETTERS = 0.92;
const PRINTED = 'system-ui, sans-serif';
const BY_HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
const NOTE_LETTERS = { size: 0.17, weight: 700, family: BY_HAND };
const OPENS_SECONDS = 0.5;

/** The board of a sign, and how far up its middle is. */
const SIGN = { width: 2.7, height: 1.3, middle: 1.5 };
/** Sticks in front of the matches and behind them. */
const STICKS = { count: 5, thick: 0.045 };
/** The two matches stand so far from the middle, as a part of the width, and so much higher than the board. */
const MATCH = { thick: 0.09, aside: 0.3, low: -0.1, above: 0.27 };
/** The paper hangs so far from the middle, right before the sticks. */
const PAPER_AWAY = 0.105;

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
  readonly family: string;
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
    for (const { text, size, weight, family } of lines) {
      const middle = (y + (size * LINE_HEIGHT) / 2) * canvas.height;
      pen.font = `${weight} ${size * canvas.height}px ${family}`;
      pen.fillText(text, canvas.width / 2, middle, canvas.width * LETTERS);
      y += size * LINE_HEIGHT;
    }
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new Mesh(twoSides(sheet), new MeshStandardMaterial({ map, roughness: 0.9 }));
}

/** Joins a sheet, where it hangs now, and the blocks around it into one mesh, so that they cost only one draw call. */
export function nail(sheet: Paper, wood: Mesh): Mesh {
  sheet.updateMatrix();
  const paper = sheet.geometry.applyMatrix4(sheet.matrix);
  const white = new Float32Array(paper.getAttribute('position').count * 3).fill(1);
  paper.setAttribute('color', new BufferAttribute(white, 3));
  // The wood takes its colour from an empty corner of the paper and from its own points.
  const corner = wood.geometry.getAttribute('uv');
  for (let i = 0; i < corner.count; i++) corner.setXY(i, 0.01, 0.01);
  sheet.material.vertexColors = true;
  const sign = new Mesh(mergeGeometries([paper, wood.geometry]), sheet.material);
  sign.castShadow = sign.receiveShadow = true;
  return sign;
}

/** Sticks on two matches. */
function buildSign(): Mesh {
  const { width, height, middle } = SIGN;
  const { count, thick } = STICKS;
  const away = (MATCH.thick + thick) / 2;
  const sticks = [away, -away].flatMap((z) =>
    layRow({ width, height, thick, count, z }).map((stick) => stick.translate(0, middle, 0)),
  );
  const top = middle + height / 2 + MATCH.above;
  const matches = [-width, width].flatMap((x) =>
    createMatch(top - MATCH.low, MATCH.thick).map((part) =>
      part.translate(x * MATCH.aside, MATCH.low, 0),
    ),
  );
  return buildWood([...sticks, ...matches]);
}

/** The proud sign of the robot, 2.7 wide, with paper on both sides. It stands on the ground and looks along Z. */
export function createSign(title: string, text: string): Mesh {
  const paper = write({ width: 2.4, height: 1, thick: PAPER_AWAY * 2, colour: PAPER }, [
    { text: title, size: 0.36, weight: 800, family: PRINTED },
    { text, size: 0.17, weight: 500, family: PRINTED },
  ]);
  paper.position.set(0, SIGN.middle, PAPER_AWAY);
  return buildSign().add(paper);
}

interface Note {
  readonly view: Mesh;
  /** Opens when the thing is repaired. Says how many seconds ago that was, 0 before. */
  draw(isRepaired: boolean, now: number): number;
}

/** A yellow note of Kirill, `size` wide and high. It looks along Z and opens `delay` seconds after the repair. */
export function createNote(lines: readonly string[], size: number, delay = 0): Note {
  const view = write(
    { width: 1, height: 1, thick: 0.01, colour: YELLOW },
    [...lines, SIGNATURE].map((text) => ({ text, ...NOTE_LETTERS })),
  );
  view.visible = false;
  let repairedAt: number | null = null;
  return {
    view,
    draw(isRepaired, now) {
      if (!isRepaired) return 0;
      repairedAt ??= now;
      const since = now - repairedAt;
      const open = pop((since - delay) / OPENS_SECONDS);
      view.visible = open > 0;
      view.scale.setScalar(size * open);
      return since;
    },
  };
}

/** A board with a few words on both sides, all lines equally high. Its middle is the middle of the board, it looks along Z. */
export function createPlate(
  width: number,
  height: number,
  lines: readonly string[],
  colour = PAPER,
): Paper {
  const size = 0.72 / lines.length;
  return write(
    { width, height, thick: 0.02, colour },
    lines.map((text) => ({ text, size, weight: 700, family: PRINTED })),
  );
}
