import { type BufferGeometry, IcosahedronGeometry } from 'three/webgpu';

/** Few faces, but its light is as soft as on something round. */
export function createPebble(): BufferGeometry {
  const pebble = new IcosahedronGeometry(1, 0);
  const points = pebble.getAttribute('position');
  pebble.setAttribute('normal', points.clone());
  return pebble;
}
