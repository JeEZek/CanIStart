import { type PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Grip, Point } from '../core/grab.ts';
import type { Walker } from '../core/walk.ts';
import { createHint } from '../ui/hint.ts';
import { canGrab, type Grabbing } from './grabbing.ts';
import * as texts from './texts.ts';

interface Handle {
  /** One step of the game. Without hands there is nothing to say. */
  step(hands: Grabbing | null, visitor: Walker): void;
  draw(grip: Grip | null): void;
  /** Is the orange part at this place of the picture? */
  isAt(x: number, y: number): boolean;
}

/** Half of the smallest place that a finger surely hits. */
const GENEROUS = 40;
/** Whoever has pulled so far needs no more words. */
const KNOWS = 0.35;

/** What the page knows about the orange part that is next: where it is in the picture, and what the hint beside it says. */
export function createHandle(camera: PerspectiveCamera, canvas: HTMLElement): Handle {
  const hint = createHint();
  const how = matchMedia('(pointer: coarse)').matches ? texts.PRESS_AND_PULL : texts.HOLD_AND_RUN;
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
    step(hands, visitor) {
      if (hands?.held) hint.step(hands.grasp.stretch < KNOWS ? texts.PULL : null);
      else hint.step(hands && canGrab(hands, visitor) ? how : null);
    },
    draw(grip) {
      isThere = grip !== null;
      if (!grip) return;
      project(grip.at, at);
      project(grip.root, root);
      hint.draw(at.x, at.y);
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
