import { Mesh, type Object3D } from 'three/webgpu';

/**
 * Farther away than this a thing has no shadow. While the camera goes along with the visitor, the shadows of the sun
 * end there anyway. When it rises one sees everything at once, and then its own shadow is the first thing that nobody misses.
 */
const SHADOWS_UNTIL = { along: 41, above: 26 };

const sizeOf = ({ geometry }: Mesh): number =>
  geometry.index?.count ?? geometry.getAttribute('position').count;

/**
 * Saves draw calls. The function that comes back wants to know how far the camera is, and whether it goes along with the
 * visitor. From farther away only the `few` largest parts have a shadow, mostly none.
 */
export function createThrift(view: Object3D): (away: number, isHis: boolean, few?: number) => void {
  const casters: Mesh[] = [];
  view.traverse((one) => {
    if (one instanceof Mesh && one.castShadow) casters.push(one);
  });
  casters.sort((one, other) => sizeOf(other) - sizeOf(one));
  let before = casters.length;
  return (away, isHis, few = 0) => {
    const isNear = away < (isHis ? SHADOWS_UNTIL.along : SHADOWS_UNTIL.above);
    const count = isNear ? casters.length : few;
    if (count === before) return;
    before = count;
    casters.forEach((one, i) => {
      one.castShadow = i < count;
    });
  };
}
