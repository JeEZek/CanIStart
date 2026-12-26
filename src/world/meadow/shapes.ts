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

/** Few faces, but its light is as soft as on something round. */
export function createPebble(detail: number): BufferGeometry {
  const pebble = new IcosahedronGeometry(1, detail);
  const points = pebble.getAttribute('position');
  pebble.setAttribute('normal', points.clone());
  return pebble;
}
