import { type PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Grip, Point } from '../core/grab.ts';
import type { Wish } from '../core/input.ts';
import type { Walker } from '../core/walk.ts';
import type { Thing } from '../things/contract.ts';
import { createHint } from '../ui/hint.ts';
import { canGrab, type Grabbing } from './grabbing.ts';
import * as texts from './texts.ts';

interface Handle {
  /** One step of the game. Without hands there is nothing to say. */
  step(hands: Grabbing | null, visitor: Walker, wish: Wish): void;
  draw(grip: Grip | null, visitor: Walker): void;
  /** It says something, so nothing else on the page should tell him what to do. */
  readonly isSpeaking: boolean;
  /** Is the orange part at this place of the picture? */
  isAt(x: number, y: number): boolean;
}

/** Half of the smallest place that a finger surely hits. */
const GENEROUS = 40;
/** Whoever has stretched it so far has understood that he has to run, and then that he has to pull. */
const RUNS = 0.45;
const KNOWS = 0.85;

/** What the page knows about the orange part that is next: where it is in the picture, and what the hint beside it says. */
export function createHandle(camera: PerspectiveCamera, canvas: HTMLElement): Handle {
  const hint = createHint();
  const how = matchMedia('(pointer: coarse)').matches
    ? { text: texts.PRESS }
    : { text: texts.HOLD, key: texts.SPACE };
  const at = new Vector3();
  const root = new Vector3();
  const him = new Vector3();
  let isThere = false;
  let isSpeaking = false;
  /** He has already pulled hard at this thing, so nobody has to tell him again. */
  let known: Thing | null = null;

  /** First he has to take it, then to run away from it, then to pull. */
  function wordsFor(
    { held, grasp: { stretch } }: Grabbing,
    isNear: boolean,
    isAsked: boolean,
  ): { text: string; key?: string } | null {
    // Whoever holds space is already on his way to it.
    if (!held) return isNear && !isAsked ? how : null;
    if (stretch >= KNOWS) known = held;
    if (held === known) return null;
    return { text: stretch < RUNS ? texts.RUN_AWAY : texts.PULL };
  }

  /** From the world to the pixels of the page. */
  function project({ x, y, z }: Point, out: Vector3): void {
    out.set(x, y, z).project(camera);
    out.x = ((out.x + 1) / 2) * canvas.clientWidth;
    out.y = ((1 - out.y) / 2) * canvas.clientHeight;
  }

  return {
    step(hands, visitor, { grabs }) {
      const words = hands && wordsFor(hands, canGrab(hands, visitor), grabs !== undefined);
      isSpeaking = words !== null;
      hint.step(words);
    },
    get isSpeaking() {
      return isSpeaking;
    },
    draw(grip, visitor) {
      isThere = grip !== null;
      if (!grip) return;
      project(grip.at, at);
      project(grip.root, root);
      project(visitor, him);
      hint.draw(at.x, at.y, him.x);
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
