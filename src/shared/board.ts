import {
  BufferAttribute,
  type BufferGeometry,
  Mesh,
  type MeshStandardNodeMaterial,
  PlaneGeometry,
} from 'three/webgpu';
import { PAPER, YELLOW } from './colours.ts';
import { createLettered, type Line, layLetters, leaveEmpty, type Size } from './letters.ts';
import { pop } from './pop.ts';
import { clearUp } from './seeThrough.ts';
import { SIGN, SIGN_NAME } from './sign.ts';
import { createMatch, layRow } from './sticks.ts';
import { SIGNATURE } from './texts.ts';
import { carve, glue, NO_WOOD } from './wood.ts';

const PRINTED = '"Arial Rounded MT Bold", ui-rounded, system-ui, sans-serif';
const BY_HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
const NOTE_LETTERS = { size: 0.17, weight: 700, family: BY_HAND };
const OPENS_SECONDS = 0.5;

/** Sticks in front of the matches and behind them. */
const STICKS = { count: 5, thick: 0.045 };
/** The two matches stand so far from the middle, as a part of the width, and so much higher than the board. */
const MATCH = { thick: 0.09, aside: 0.3, low: -0.1, above: 0.27 };
/** About as high as this is one stick of a plate, and so far its back is from its front. */
const PLATE = { stick: 0.24, thick: 0.045 };
/** The lines of a plate are red if they are at least so high. Smaller letters are easier to read in the dark paint. */
const RED_FROM = 0.36;
/** A note is not flat: its lower edge comes to the front, one corner more than the other. */
const CURL = { parts: 6, bottom: 0.1, corner: 0.2, thick: 0.004 };

/** Something with words on it. */
type Paper = Mesh<BufferGeometry, MeshStandardNodeMaterial>;

/** Puts glued pieces on the stage, with light and shadow. */
export function show(shape: BufferGeometry, material: MeshStandardNodeMaterial): Paper {
  const paper = new Mesh(shape, material);
  paper.castShadow = paper.receiveShadow = true;
  return paper;
}

/** Joins a sheet, where it hangs now, and the blocks around it into one mesh, so that they cost only one draw call. */
export function nail(sheet: Paper, blocks: Mesh): Mesh {
  sheet.updateMatrix();
  const shape = leaveEmpty(blocks.geometry);
  const noWood = new Float32Array(shape.getAttribute('position').count * 4);
  shape.setAttribute('grain', new BufferAttribute(noWood, 4));
  return show(glue([sheet.geometry.applyMatrix4(sheet.matrix), shape]), sheet.material);
}

/** A line in the letters of all signs. `size` is a part of the height of the board. */
export const paint = (text: string, size: number, isRed = false): Line => ({
  text,
  size,
  isRed,
  weight: 500,
  family: PRINTED,
});

interface Board extends Size {
  /** How high its middle is above the ground. */
  readonly middle: number;
  /** The paint on its sticks. Without it they are bare wood. */
  readonly colour?: number;
}

/** Sticks on two matches, with words on both sides. */
function buildSign(board: Board, lines: readonly Line[]): Mesh {
  const { width, height, middle, colour } = board;
  const { count, thick } = STICKS;
  const away = (MATCH.thick + thick) / 2;
  const sticks = [away, -away].flatMap((z) =>
    layRow({ width, height, thick, count, z, colour }).map((stick) =>
      layLetters(stick, board).translate(0, middle, 0),
    ),
  );
  const top = middle + height / 2 + MATCH.above;
  const matches = [-width, width].flatMap((x) =>
    createMatch(top - MATCH.low, MATCH.thick).map((part) =>
      leaveEmpty(part.translate(x * MATCH.aside, MATCH.low, 0)),
    ),
  );
  const sign = show(glue([...sticks, ...matches]), clearUp(createLettered(board, lines)));
  sign.name = SIGN_NAME;
  return sign;
}

/** The proud sign of the robot, 2.7 wide. It stands on the ground and looks along Z. `solidSign` says what is in the way there. */
export const createSign = (title: string, text: string): Mesh =>
  buildSign(SIGN, [paint(title, 0.38, true), paint(text, 0.17)]);

/** The same with any size and only large red words, for what everybody has to see. */
export const createLargeSign = (board: Board, lines: readonly string[]): Mesh =>
  buildSign(
    board,
    lines.map((text) => paint(text, 0.7 / lines.length, true)),
  );

interface Note {
  readonly view: Mesh;
  /** Opens when the thing is repaired. Says how many seconds ago that was, 0 before. */
  draw(isRepaired: boolean, now: number): number;
}

/** Thin paper with a colour on both sides. */
function cutPaper({ width, height }: Size, colour: number, thick: number): BufferGeometry {
  const front = new PlaneGeometry(width, height, CURL.parts, CURL.parts);
  const back = front.clone().rotateY(Math.PI).translate(0, 0, -thick);
  return layLetters(carve(glue([front, back]), colour, NO_WOOD), { width, height });
}

/** Bends a note of the size 1, so that it looks like paper that has been in a pocket. */
function curl(note: BufferGeometry): BufferGeometry {
  const place = note.getAttribute('position');
  for (let i = 0; i < place.count; i++) {
    const low = 0.5 - place.getY(i);
    const right = 0.5 + place.getX(i);
    place.setZ(i, place.getZ(i) + low ** 2 * (CURL.bottom + CURL.corner * right ** 2));
  }
  note.computeVertexNormals();
  return note;
}

/** A yellow note of Kirill, `size` wide and high. One never sees through it. It looks along Z and opens `delay` seconds after the repair. */
export function createNote(lines: readonly string[], size: number, delay = 0): Note {
  const sheet = { width: 1, height: 1 };
  const view = show(
    curl(cutPaper(sheet, YELLOW, CURL.thick)),
    createLettered(
      sheet,
      [...lines, SIGNATURE].map((text) => ({ text, ...NOTE_LETTERS })),
    ),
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

/** Sticks with a few words. Every line has at least one stick for itself. */
function layPlate({ width, height }: Size, lines: number): BufferGeometry {
  const { thick, stick } = PLATE;
  const count = Math.max(lines, Math.round(height / stick));
  const row = layRow({ width, height, thick, count, z: 0 });
  return glue(row.map((one) => layLetters(one, { width, height })));
}

/**
 * A board with a few words on both sides, all lines equally high. Its middle is the middle of the board, it looks along Z.
 * The robot nails it together from sticks. In any other colour it is a smooth sheet.
 */
export function createPlate(
  width: number,
  height: number,
  lines: readonly string[],
  colour = PAPER,
): Paper {
  const isWood = colour === PAPER;
  const sheet = { width, height };
  const isRed = isWood && height / lines.length >= RED_FROM;
  return show(
    isWood ? layPlate(sheet, lines.length) : cutPaper(sheet, colour, 0.02),
    clearUp(
      createLettered(
        sheet,
        lines.map((text) => paint(text, 0.8 / lines.length, isRed)),
      ),
    ),
  );
}
