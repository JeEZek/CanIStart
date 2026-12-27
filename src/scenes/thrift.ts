import { Mesh, type Object3D } from 'three/webgpu';

/** From so far away a part with a smaller radius is only a dot, for example a sign or a person. */
const SMALL = 1.5;
/**
 * Farther away than this a thing has no shadow, and still farther away its small parts are left out. While the
 * camera goes along with the visitor, the shadows end there anyway and no part is ever missing. But high above the
 * village one sees everything at once.
 */
const ALONG = { shadows: 41, small: 120 };
const FROM_ABOVE = { shadows: 26, small: 40 };
/** No camera shows this layer. */
const LEFT_OUT = 1;

/** Leaves out what would only cost draw calls. The function that comes back wants to know how far the camera is. */
export function createThrift(view: Object3D): (away: number, isHis: boolean) => void {
  const casters: Mesh[] = [];
  const small: Mesh[] = [];
  view.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    if (one.castShadow) casters.push(one);
    one.geometry.computeBoundingSphere();
    if ((one.geometry.boundingSphere?.radius ?? SMALL) < SMALL) small.push(one);
  });
  let hasShadow = true;
  let hasSmall = true;
  return (away, isHis) => {
    const until = isHis ? ALONG : FROM_ABOVE;
    if (away < until.shadows !== hasShadow) {
      hasShadow = !hasShadow;
      for (const one of casters) one.castShadow = hasShadow;
    }
    if (away < until.small !== hasSmall) {
      hasSmall = !hasSmall;
      for (const one of small) one.layers.set(hasSmall ? 0 : LEFT_OUT);
    }
  };
}
