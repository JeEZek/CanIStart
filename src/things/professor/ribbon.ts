import { attribute, frontFacing, mix, select, step, vec3 } from 'three/tsl';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Mesh,
  MeshStandardNodeMaterial,
  type Node,
  Vector3,
} from 'three/webgpu';

/** Stronger than the other orange things, because the evening sun makes it pale. The side that sticks is lighter. */
const ORANGE = 0xff7300;
const STICKY = 0xffa95c;
/** The colour of his gown. It sticks on the back of the tape that has torn it off. */
const GOWN = 0xa81f27;
const ROUGH = 0.9;
/** A row has so many corners, and each end so many teeth, because it was cut off with a saw. */
const ACROSS = 9;
const TEETH = ACROSS - 1;
const TOOTH = 0.028;

/** One row of a ribbon: its middle, the ways across and along it, both 1 long, and its width. */
export interface Row {
  readonly at: Vector3;
  readonly across: Vector3;
  readonly along: Vector3;
  wide: number;
}

export interface Ribbons {
  readonly view: Mesh;
  lay(ribbon: number, number: number, row: Row): void;
}

/** Says which rows of which ribbon stick on his gown. */
type OnGown = (ribbon: number, number: number) => boolean;

const paint = (colour: number): Node<'vec3'> => vec3(...new Color(colour).toArray());

/** So many corners has a ribbon: the teeth of its first end, then all rows, then the teeth of its other end. */
const countCorners = (rows: number): number => rows * ACROSS + 2 * TEETH;

function listFaces(count: number, rows: number): number[] {
  const faces: number[] = [];
  for (let ribbon = 0; ribbon < count; ribbon++) {
    const teeth = ribbon * countCorners(rows);
    const body = teeth + TEETH;
    const last = body + (rows - 1) * ACROSS;
    for (let i = 0; i < TEETH; i++) {
      faces.push(teeth + i, body + i + 1, body + i);
      faces.push(last + i, last + i + 1, last + ACROSS + i);
      for (let a = body + i; a < last; a += ACROSS)
        faces.push(a, a + 1, a + ACROSS, a + 1, a + ACROSS + 1, a + ACROSS);
    }
  }
  return faces;
}

/** Where some of the print has come off with the tape: more than a half are ragged islands that do not reach its edges. */
function listTorn(count: number, rows: number, isOnGown: OnGown): Float32Array {
  const corners = countCorners(rows);
  return Float32Array.from({ length: count * corners }, (_, i) => {
    const inside = (i % corners) - TEETH;
    const column = inside % ACROSS;
    if (inside < 0 || column === 0 || column === TEETH) return 0;
    const isTorn = isOnGown(Math.floor(i / corners), Math.floor(inside / ACROSS));
    return isTorn ? 0.3 + ((i * 0.618) % 1) : 0;
  });
}

/** Strips of tape in one mesh. They are bent anew for every picture, always in the same memory. */
export function createRibbons(count: number, rows: number, isOnGown: OnGown): Ribbons {
  const corners = countCorners(rows);
  const places = new BufferAttribute(new Float32Array(count * corners * 3), 3);
  const normals = new BufferAttribute(new Float32Array(count * corners * 3), 3);
  const shape = new BufferGeometry()
    .setAttribute('position', places.setUsage(DynamicDrawUsage))
    .setAttribute('normal', normals.setUsage(DynamicDrawUsage))
    .setAttribute('torn', new BufferAttribute(listTorn(count, rows, isOnGown), 1))
    .setIndex(listFaces(count, rows));
  const material = new MeshStandardNodeMaterial({ roughness: ROUGH, side: DoubleSide });
  const back = mix(paint(STICKY), paint(GOWN), step(0.5, attribute<'float'>('torn', 'float')));
  material.colorNode = select(frontFacing, paint(ORANGE), back);
  const view = new Mesh(shape, material);
  view.castShadow = view.receiveShadow = true;
  // It is somewhere else in every picture.
  view.frustumCulled = false;
  const place = new Vector3();
  const normal = new Vector3();

  /** One corner: `part` of its width from the middle, and `out` farther along. */
  function put(corner: number, { at, across, along, wide }: Row, part: number, out: number): void {
    place
      .copy(at)
      .addScaledVector(across, part * wide)
      .addScaledVector(along, out);
    places.setXYZ(corner, place.x, place.y, place.z);
    normals.setXYZ(corner, normal.x, normal.y, normal.z);
  }

  return {
    view,
    lay(ribbon, number, row) {
      const teeth = ribbon * corners;
      const first = teeth + TEETH + number * ACROSS;
      normal.crossVectors(row.across, row.along);
      for (let i = 0; i < ACROSS; i++) put(first + i, row, i / TEETH - 0.5, 0);
      for (let i = 0; i < TEETH; i++) {
        const part = (i + 0.5) / TEETH - 0.5;
        if (number === 0) put(teeth + i, row, part, -TOOTH);
        if (number === rows - 1) put(first + ACROSS + i, row, part, TOOTH);
      }
      places.needsUpdate = normals.needsUpdate = true;
    },
  };
}
