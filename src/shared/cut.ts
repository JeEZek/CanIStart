import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  type BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  type Mesh,
  type MeshStandardNodeMaterial,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
} from 'three/webgpu';
import { show } from './board.ts';
import { leaveEmpty } from './letters.ts';
import { carve, glue, NO_WOOD } from './wood.ts';

type Outline = readonly (readonly [x: number, y: number])[];
type Triple = readonly [x: number, y: number, z: number];

const EDGE = 0.008;
/** Edges that are sharper than this stay sharp, in radians. */
const CREASE = 0.7;
const QUARTER = Math.PI / 2;
const UP = new Vector3(0, 1, 0);

/**
 * A flat piece along an outline, its edges a little rounded. It looks along Z, and its zero point is the one of the
 * outline, half as deep as it is thick. If one sees wood, the fibres run along X.
 */
export function cutOut(
  outline: Outline,
  thick: number,
  colour: number,
  shows = NO_WOOD,
): BufferGeometry {
  const rough = new ExtrudeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, y))), {
    depth: thick - EDGE * 2,
    bevelThickness: EDGE,
    bevelSize: EDGE,
    bevelOffset: -EDGE,
    bevelSegments: 1,
  }).translate(0, 0, EDGE - thick / 2);
  rough.deleteAttribute('uv');
  const piece = mergeVertices(toCreasedNormals(rough, CREASE));
  return carve(piece.rotateZ(QUARTER), colour, shows).rotateZ(-QUARTER);
}

/** The outline of a sheet with round corners. */
export function roundOff(width: number, height: number, radius: number, parts = 3): Outline {
  const corners = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ] as const;
  return corners.flatMap(([right, up], corner) =>
    Array.from({ length: parts + 1 }, (_, i) => {
      const angle = (corner + i / parts) * QUARTER;
      return [
        right * (width / 2 - radius) + Math.cos(angle) * radius,
        up * (height / 2 - radius) + Math.sin(angle) * radius,
      ] as const;
    }),
  );
}

/** A round post, a stick or a piece of a rope between two points. The fibres run along it. */
export function layRod(
  from: Triple,
  to: Triple,
  [below, above]: readonly [below: number, above: number],
  colour: number,
  shows = NO_WOOD,
  sides = 8,
): BufferGeometry {
  const start = new Vector3(...from);
  const way = new Vector3(...to).sub(start);
  const long = way.length();
  const turn = new Quaternion().setFromUnitVectors(UP, way.normalize());
  return carve(new CylinderGeometry(above, below, long, sides), colour, shows)
    .translate(0, long / 2, 0)
    .applyQuaternion(turn)
    .translate(...from);
}

/** Joins a plate, where it hangs now, and the wood that carries it into one mesh, so that they cost only one draw call. */
export function mount(
  plate: Mesh<BufferGeometry, MeshStandardNodeMaterial>,
  wood: readonly BufferGeometry[],
): Mesh {
  plate.updateMatrix();
  const parts = [plate.geometry.applyMatrix4(plate.matrix), ...wood.map(leaveEmpty)];
  return show(glue(parts), plate.material);
}
