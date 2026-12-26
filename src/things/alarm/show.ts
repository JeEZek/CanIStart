import type { Object3D } from 'three/webgpu';

/** Not quite 0, a flat shape has no light. */
const NOTHING = 0.0001;

/** Makes a part so many times as large as it is in the file. With 0 nobody sees it. */
export const show = (part: Object3D, size: number) => part.scale.setScalar(Math.max(NOTHING, size));
