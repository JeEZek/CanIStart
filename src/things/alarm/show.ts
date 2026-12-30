import { type Object3D, Sphere, Vector3 } from 'three/webgpu';

/** Not quite 0, a flat shape has no light. */
const NOTHING = 0.0001;

/** Whatever moves here stays inside of it, also the sock that flies far away. Whoever looks elsewhere does not draw it. */
export const AROUND = new Sphere(new Vector3(4.5, 2.5, 0), 9);

/** Makes a part so many times as large as it is in the file. With 0 nobody sees it. */
export const show = (part: Object3D, size: number) => part.scale.setScalar(Math.max(NOTHING, size));
