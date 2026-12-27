import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Mesh,
  MeshStandardNodeMaterial,
  Vector3,
} from 'three/webgpu';

/** Stronger than the other orange things, because the evening sun makes it pale. */
const ORANGE = 0xff7300;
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

/** Strips of tape in one mesh. They are bent anew for every picture, always in the same memory. */
export function createRibbons(count: number, rows: number): Ribbons {
  const corners = countCorners(rows);
  const places = new BufferAttribute(new Float32Array(count * corners * 3), 3);
  const normals = new BufferAttribute(new Float32Array(count * corners * 3), 3);
  const shape = new BufferGeometry()
    .setAttribute('position', places.setUsage(DynamicDrawUsage))
    .setAttribute('normal', normals.setUsage(DynamicDrawUsage))
    .setIndex(listFaces(count, rows));
  const material = { color: ORANGE, roughness: ROUGH, side: DoubleSide };
  const view = new Mesh(shape, new MeshStandardNodeMaterial(material));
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
