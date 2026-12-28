import { Mesh, type Object3D } from 'three/webgpu';

/**
 * Farther away than this a thing has no shadow. While the camera goes along with the visitor, the shadows of the sun
 * end there anyway. When it rises one sees everything at once, and then its own shadow is the first thing that nobody misses.
 */
const SHADOWS_UNTIL = { along: 41, above: 26 };

/** Saves draw calls. The function that comes back wants to know how far the camera is, and whether it goes along with the visitor. */
export function createThrift(view: Object3D): (away: number, isHis: boolean) => void {
  const casters: Mesh[] = [];
  view.traverse((one) => {
    if (one instanceof Mesh && one.castShadow) casters.push(one);
  });
  let hasShadow = true;
  return (away, isHis) => {
    if (away < (isHis ? SHADOWS_UNTIL.along : SHADOWS_UNTIL.above) === hasShadow) return;
    hasShadow = !hasShadow;
    for (const one of casters) one.castShadow = hasShadow;
  };
}
