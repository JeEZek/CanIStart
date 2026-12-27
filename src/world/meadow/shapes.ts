import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry } from 'three/webgpu';

const PETALS = 5;
/** Between two petals the rim is so much nearer to the middle, and the middle lies so deep. */
const FLOWER = { notch: 0.56, deep: 0.16 };
const HEART = [1, 0.62, 0.12] as const;

/** Petals around a yellow heart. The petals are white, every flower gives them its own colour. */
export function createFlower(): BufferGeometry {
  const rim = Array.from({ length: PETALS * 2 }, (_, i) => {
    const angle = (i / PETALS) * Math.PI;
    const out = i % 2 ? FLOWER.notch : 1;
    return [Math.cos(angle) * out * 0.5, 0, Math.sin(angle) * out * 0.5];
  });
  const corners: number[] = [];
  const colours: number[] = [];
  rim.forEach((point, i) => {
    corners.push(0, -FLOWER.deep, 0, ...(rim[(i + 1) % rim.length] ?? point), ...point);
    colours.push(...HEART, 1, 1, 1, 1, 1, 1);
  });
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(corners, 3));
  shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
  shape.computeVertexNormals();
  return shape;
}

/** Two triangles, folded along the middle. */
export function createLeaf(): BufferGeometry {
  const [stem, tip] = [
    [0, 0, -0.5],
    [0, 0, 0.5],
  ];
  const [left, right] = [
    [-0.3, 0.12, 0.04],
    [0.3, 0.12, 0.04],
  ];
  const shape = new BufferGeometry();
  const corners = [stem, left, tip, stem, tip, right].flat();
  shape.setAttribute('position', new Float32BufferAttribute(corners, 3));
  shape.computeVertexNormals();
  return shape;
}

/** Few faces, but its light is as soft as on something round. */
export function createPebble(detail: number): BufferGeometry {
  const pebble = new IcosahedronGeometry(1, detail);
  const points = pebble.getAttribute('position');
  pebble.setAttribute('normal', points.clone());
  return pebble;
}
