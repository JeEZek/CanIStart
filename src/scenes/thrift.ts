import { Mesh, type Object3D } from 'three/webgpu';

/** Beyond this distance the lens is so soft that nobody misses a shadow. */
const SHADOWS_UNTIL = 30;
/** From so far away a part with a smaller radius is only a dot, for example a sign or a person. */
const SMALL = 1.5;
const SMALL_UNTIL = 120;
/** No camera shows this layer. */
const LEFT_OUT = 1;

/**
 * Leaves out what would only cost draw calls from far away: first the shadows, then the small parts.
 * The function that comes back wants to know how far the camera is.
 */
export function createThrift(view: Object3D): (away: number) => void {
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
  return (away) => {
    if (away < SHADOWS_UNTIL !== hasShadow) {
      hasShadow = !hasShadow;
      for (const one of casters) one.castShadow = hasShadow;
    }
    if (away < SMALL_UNTIL !== hasSmall) {
      hasSmall = !hasSmall;
      for (const one of small) one.layers.set(hasSmall ? 0 : LEFT_OUT);
    }
  };
}
