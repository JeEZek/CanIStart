import { type PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Grip, Point } from '../core/grab.ts';

interface Handle {
  draw(grip: Grip | null): void;
  /** Is the orange part at this place of the picture? */
  isAt(x: number, y: number): boolean;
}

/** Half of the smallest place that a finger surely hits. */
const GENEROUS = 40;

/** What the page knows about the orange part that is next: where it is in the picture. */
export function createHandle(camera: PerspectiveCamera, canvas: HTMLElement): Handle {
  const at = new Vector3();
  const root = new Vector3();
  let isThere = false;

  /** From the world to the pixels of the page. */
  function project({ x, y, z }: Point, out: Vector3): void {
    out.set(x, y, z).project(camera);
    out.x = ((out.x + 1) / 2) * canvas.clientWidth;
    out.y = ((1 - out.y) / 2) * canvas.clientHeight;
  }

  return {
    draw(grip) {
      isThere = grip !== null;
      if (!grip) return;
      project(grip.at, at);
      project(grip.root, root);
    },
    isAt(x, y) {
      if (!isThere || at.z > 1) return false;
      const wayX = root.x - at.x;
      const wayY = root.y - at.y;
      const part = ((x - at.x) * wayX + (y - at.y) * wayY) / (wayX ** 2 + wayY ** 2 || 1);
      const near = Math.min(1, Math.max(0, part));
      return Math.hypot(x - at.x - wayX * near, y - at.y - wayY * near) < GENEROUS;
    },
  };
}
