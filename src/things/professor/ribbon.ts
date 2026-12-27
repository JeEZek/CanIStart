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
/** A row has a corner at both sides. */
const ACROSS = 2;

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

function listFaces(count: number, rows: number): number[] {
  const faces: number[] = [];
  for (let ribbon = 0; ribbon < count; ribbon++) {
    const body = ribbon * rows * ACROSS;
    const last = body + (rows - 1) * ACROSS;
    for (let a = body; a < last; a += ACROSS) faces.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  return faces;
}

/** Strips of tape in one mesh. They are bent anew for every picture, always in the same memory. */
export function createRibbons(count: number, rows: number): Ribbons {
  const corners = rows * ACROSS;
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

  /** One corner: `part` of its width from the middle. */
  function put(corner: number, { at, across, wide }: Row, part: number): void {
    place.copy(at).addScaledVector(across, part * wide);
    places.setXYZ(corner, place.x, place.y, place.z);
    normals.setXYZ(corner, normal.x, normal.y, normal.z);
  }

  return {
    view,
    lay(ribbon, number, row) {
      const first = ribbon * corners + number * ACROSS;
      normal.crossVectors(row.across, row.along);
      put(first, row, -0.5);
      put(first + 1, row, 0.5);
      places.needsUpdate = normals.needsUpdate = true;
    },
  };
}
