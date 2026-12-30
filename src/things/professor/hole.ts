import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  PlaneGeometry,
} from 'three/webgpu';
import { carve, glue, NO_WOOD } from '../../shared/wood.ts';
import { paperDice as dice } from './dice.ts';
import { FACE } from './outline.ts';
import { THICK } from './wayDown.ts';

/** The paper face is a square sheet, so wide from its middle, and lies so high on the print. One only sees its edge. */
const SHEET = { half: 0.53, edge: 0.016, high: 0.008, colour: 0xfffbf0 };
/** Strips of tape at its corners: so long, so wide, and each a little crooked. */
const TAPE = { long: 0.36, wide: 0.115, colour: 0xf2dc9a, crooked: [0.1, -0.16, 0.2, -0.08] };
const CARD = 0x8f5c2e;
/** The torn paper that stands up all around the hole. */
const TONGUES = { count: 17, least: 0.16, more: 0.13, colour: 0xf4c9a4 };

/** A flat strip on the print, with its middle here. */
const strip = (long: number, wide: number, turn: number, x: number, y: number, high: number) =>
  new PlaneGeometry(long, wide).rotateZ(turn).translate(x, y, high);

/** The way through the board, from its print to its back. */
const buildWall = (): BufferGeometry =>
  carve(
    new CylinderGeometry(FACE.radius, FACE.radius, THICK - 0.004, 48, 1, true)
      .rotateX(Math.PI / 2)
      .translate(0, 0, -THICK / 2),
    CARD,
    NO_WOOD,
  );

/** Triangles that go from the paper up through the hole. Up is away from the print. */
function buildTongues(): BufferGeometry {
  const { count, least, more, colour } = TONGUES;
  const corners = Array.from({ length: count }, (_, i) => {
    const middle = ((i + 0.3 * dice(i)) / count) * Math.PI * 2 - Math.PI;
    const half = (Math.PI / count) * 1.05;
    const high = THICK + least * 0.4 + more * dice(i * 3 + 1);
    const out = FACE.radius + 0.1 + 0.12 * dice(i * 7 + 2);
    const at = (angle: number, far: number, z: number) => [
      Math.cos(angle) * far,
      Math.sin(angle) * far,
      z,
    ];
    const root = (angle: number) => at(angle, FACE.radius - 0.012, -THICK * 0.5);
    const tip = at(middle + 0.12 * (dice(i * 5) - 0.5), out, -high);
    return [...root(middle - half), ...root(middle + half), ...tip];
  });
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(corners.flat()), 3));
  shape.computeVertexNormals();
  return carve(shape, colour, NO_WOOD);
}

/** The paper face that hides the hole. Its zero point is the middle of the hole, on the print. */
export function buildPaperFace(): BufferGeometry {
  const { half, edge, high, colour } = SHEET;
  const edges = [-half, half].flatMap((far) => [
    strip(half * 2, edge, 0, 0, far, high),
    strip(edge, half * 2, 0, far, 0, high),
  ]);
  // From behind one sees that there is only paper in the hole.
  const back = new CircleGeometry(FACE.radius, 40).rotateY(Math.PI).translate(0, 0, -0.02);
  const tapes = TAPE.crooked.map((crooked, i) => {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const [x, y] = [Math.cos(angle) * half * 1.34, Math.sin(angle) * half * 1.34];
    return strip(TAPE.long, TAPE.wide, angle + Math.PI / 2 + crooked, x, y, high + 0.006);
  });
  return glue([
    buildWall(),
    ...[...edges, back].map((sheet) => carve(sheet, colour, NO_WOOD)),
    ...tapes.map((tape) => carve(tape, TAPE.colour, NO_WOOD)),
  ]);
}

/** What is left of it when a head has burst through. */
export const buildTornFace = (): BufferGeometry => glue([buildWall(), buildTongues()]);
