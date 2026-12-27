import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry,
  type BufferGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
} from 'three/webgpu';
import { carve, NO_WOOD, SAWN } from './wood.ts';

const PALE_WOOD = 0xfdeedd;
const MATCH_WOOD = 0xf9e4c6;
const MATCH_HEAD = 0xd23a24;
const GAP = 0.006;
const EDGE = 0.009;
const ROUND = 5;
/** Edges that are sharper than this stay sharp, in radians. */
const CREASE = 0.7;
/** The one who built it was in a hurry: every stick lies a little differently. */
const UNEVEN = { long: 0.07, aside: 0.03, out: 0.008, turn: 0.007 };
/** How thick the board between the sticks is, as a part of them. */
const HIDDEN = 0.55;
const HEAD = { radius: 0.105, long: 1.4 };

/** A number between -1 and 1, always the same one for the same stick. */
const wobble = (i: number, what: number) => Math.sin(i * 12.9 + what * 4.1 + 1.3);

/** A flat stick with round ends, like the one of an ice lolly. It lies along X, its middle is the zero point. */
function createStick(long: number, high: number, thick: number, colour: number): BufferGeometry {
  const radius = high / 2 - EDGE;
  const side = long / 2 - high / 2;
  const outline = new Shape()
    .absarc(-side, 0, radius, Math.PI / 2, -Math.PI / 2, false)
    .absarc(side, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  const flat = new ExtrudeGeometry(outline, {
    depth: thick - EDGE * 2,
    bevelThickness: EDGE,
    bevelSize: EDGE,
    bevelSegments: 1,
    curveSegments: ROUND,
  }).translate(0, 0, EDGE - thick / 2);
  flat.deleteAttribute('uv');
  const stick = mergeVertices(toCreasedNormals(flat, CREASE));
  // The fibres run along the stick.
  return carve(stick.rotateZ(Math.PI / 2), colour, SAWN).rotateZ(-Math.PI / 2);
}

interface Row {
  readonly width: number;
  readonly height: number;
  readonly thick: number;
  readonly count: number;
  /** The middle of the sticks, in front of the zero point. */
  readonly z: number;
  /** Bare wood without it. */
  readonly colour?: number;
}

/**
 * Sticks one above the other. Their middle is the zero point, they look along Z.
 * A thin board lies hidden in the middle of them. It closes the gaps, so that no letter falls apart.
 */
export function layRow({
  width,
  height,
  thick,
  count,
  z,
  colour = PALE_WOOD,
}: Row): BufferGeometry[] {
  const pitch = height / count;
  const sticks = Array.from({ length: count }, (_, i) =>
    createStick(width + wobble(i, 1) * UNEVEN.long, pitch - GAP, thick, colour)
      .rotateZ(wobble(i, 2) * UNEVEN.turn)
      .translate(
        wobble(i, 3) * UNEVEN.aside,
        (i + 0.5) * pitch - height / 2,
        z + wobble(i, 4) * UNEVEN.out,
      ),
  );
  const hidden = new BoxGeometry(width - pitch * 1.3, height - pitch, thick * HIDDEN);
  return [...sticks, carve(hidden, MATCH_WOOD, SAWN).translate(0, 0, z)];
}

/** A large match. It stands on its zero point, `high` without its head. */
export function createMatch(high: number, thick: number): BufferGeometry[] {
  return [
    carve(new BoxGeometry(thick, high, thick), MATCH_WOOD, SAWN).translate(0, high / 2, 0),
    carve(new SphereGeometry(HEAD.radius, 12, 8), MATCH_HEAD, NO_WOOD)
      .scale(1, HEAD.long, 1)
      .translate(0, high, 0),
  ];
}
