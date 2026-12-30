import { type PerspectiveCamera, Vector3 } from 'three/webgpu';

/** A place on the page, in pixels. */
export interface Place {
  x: number;
  y: number;
}

/** Knows where a point of the world is on the page. */
export function createPixels(
  camera: PerspectiveCamera,
  canvas: HTMLElement,
): (x: number, y: number, z: number) => Place {
  const spot = new Vector3();
  return (x, y, z) => {
    spot.set(x, y, z).project(camera);
    return {
      x: ((spot.x + 1) / 2) * canvas.clientWidth,
      y: ((1 - spot.y) / 2) * canvas.clientHeight,
    };
  };
}
