import type { PerspectiveCamera } from 'three/webgpu';
import { type InPicture, listen, type Wish } from '../core/input.ts';
import { createThumbs } from '../ui/thumbs.ts';
import { createHandle, type Handle } from './handle.ts';
import * as texts from './texts.ts';

interface Controls {
  /** The orange part that is next, and the hint for it. */
  readonly handle: Handle;
  /**
   * What the person wants in this step. `him` says where in the picture the visitor is. As long as he may run there is
   * something for two thumbs on a phone.
   */
  askWish(him: InPicture, mayRun: boolean): Wish;
}

/** Everything somebody plays with: keys, mouse and fingers. While `isPaused` says yes nobody wants anything. */
export function createControls(
  camera: PerspectiveCamera,
  canvas: HTMLElement,
  isPaused: () => boolean,
  isMapUp: () => boolean,
): Controls {
  const thumbs = matchMedia('(pointer: coarse)').matches ? createThumbs(texts.JUMP) : null;
  const handle = createHandle(camera, canvas, thumbs);
  // A tap that puts the map away must not take what lies behind it.
  const isOrange = (x: number, y: number) => !isMapUp() && handle.isAt(x, y);
  const ask = listen(canvas, isPaused, isOrange, thumbs?.stick);
  return {
    handle,
    askWish(him, mayRun) {
      thumbs?.show(mayRun);
      return ask(him);
    },
  };
}
