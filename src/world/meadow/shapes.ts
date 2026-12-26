import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry } from 'three/webgpu';

/** A flat shape around a slightly deeper middle, `rays` points far out and as many close to it. */
export function star(rays: number, close: number, deep: number): BufferGeometry {
  const rim = Array.from({ length: rays * 2 }, (_, i) => {
    const angle = (i / rays) * Math.PI;
    const out = i % 2 ? close : 1;
    return [Math.cos(angle) * out * 0.5, 0, Math.sin(angle) * out * 0.5];
  });
  const corners = rim.flatMap((point, i) => [
    [0, -deep, 0],
    rim[(i + 1) % rim.length] ?? point,
    point,
  ]);
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3));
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
