import type { PerspectiveCamera } from 'three/webgpu';
import { type InPicture, listen, type Wish } from '../core/input.ts';
import { createHandle, type Handle } from './handle.ts';

interface Controls {
  /** The orange part that is next, and the hint for it. */
  readonly handle: Handle;
  /** What the person wants in this step. `him` says where in the picture the visitor is. */
  askWish(him: InPicture): Wish;
}

/** Everything somebody plays with. While `isPaused` says yes nobody wants anything. */
export function createControls(
  camera: PerspectiveCamera,
  canvas: HTMLElement,
  isPaused: () => boolean,
  isMapUp: () => boolean,
): Controls {
  const handle = createHandle(camera, canvas);
  // A tap that puts the map away must not take what lies behind it.
  const isOrange = (x: number, y: number) => !isMapUp() && handle.isAt(x, y);
  return { handle, askWish: listen(canvas, isPaused, isOrange) };
}
