import { type PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Act } from '../core/act.ts';
import type { Grip, Point } from '../core/grab.ts';
import type { Wish } from '../core/input.ts';
import type { Walker } from '../core/walk.ts';
import type { Thing } from '../things/contract.ts';
import { createArrowKey } from '../ui/arrowKey.ts';
import { createHint } from '../ui/hint.ts';
import type { Thumbs } from '../ui/thumbs.ts';
import { canGrab, type Grabbing } from './grabbing.ts';
import * as texts from './texts.ts';

export interface Handle {
  /** One step of the game. Without hands there is nothing to say. */
  step(hands: Grabbing | null, visitor: Walker, wish: Wish, act: Act | null): void;
  draw(grip: Grip | null, visitor: Walker, act: Act | null): void;
  /** It says something, so nothing else on the page should tell him what to do. */
  readonly isSpeaking: boolean;
  /** Is the orange part at this place of the picture? */
  isAt(x: number, y: number): boolean;
}

/** Half of the smallest place that a finger surely hits. */
const GENEROUS = 40;
/** The hint stands so many pixels above his feet when something takes him along. */
const ABOVE = 60;
/** Whoever has stretched it so far has understood that he has to run, and then that he has to pull. */
const RUNS = 0.45;
const KNOWS = 0.85;

/** What the page knows about the orange part that is next: where it is in the picture, and what the hint beside it says. */
export function createHandle(
  camera: PerspectiveCamera,
  canvas: HTMLElement,
  thumbs: Thumbs | null,
): Handle {
  const hint = thumbs?.hint ?? createHint();
  const arrowKey = createArrowKey();
  /** What space does here. The button of a phone is a key itself. */
  const how = (text = thumbs ? texts.HOLD_IT : texts.HOLD) =>
    thumbs ? { text } : { text, key: texts.SPACE };
  const at = new Vector3();
  const root = new Vector3();
  const him = new Vector3();
  let isThere = false;
  let isSpeaking = false;
  /** He has already pulled hard at this thing, so nobody has to tell him again. */
  let known: Thing | null = null;

  /** First he has to take it, then to run away from it, then to pull. */
  function wordsFor(
    { held, grip, grasp: { stretch } }: Grabbing,
    isNear: boolean,
    isAsked: boolean,
  ): { text: string; key?: string } | null {
    // Whoever holds space is already on his way to it.
    if (!held) return isNear && !isAsked ? how(grip?.hint) : null;
    if (grip?.whenHeld) return { text: grip.whenHeld };
    if (stretch >= KNOWS) known = held;
    // What has a hint of its own does not want to be pulled.
    if (held === known || grip?.hint) return null;
    const runs = thumbs ? texts.RUN : texts.RUN_AWAY;
    return { text: stretch < RUNS ? runs : texts.PULL };
  }

  /** From the world to the pixels of the page. */
  function project({ x, y, z }: Point, out: Vector3): void {
    out.set(x, y, z).project(camera);
    out.x = ((out.x + 1) / 2) * canvas.clientWidth;
    out.y = ((1 - out.y) / 2) * canvas.clientHeight;
  }

  return {
    step(hands, visitor, { grabs }, act) {
      const words = act
        ? act.hint !== undefined && how(act.hint)
        : hands && wordsFor(hands, canGrab(hands, visitor), grabs !== undefined);
      isSpeaking = Boolean(words) || act?.arrow !== undefined;
      arrowKey.step(act?.arrow ?? null);
      hint.step(words || null);
    },
    get isSpeaking() {
      return isSpeaking;
    },
    draw(grip, visitor, act) {
      isThere = grip !== null;
      project(act?.around ?? visitor, him);
      if (act) hint.draw(him.x, him.y - ABOVE, him.x);
      if (act?.arrow && act.around) {
        const { x, y, z } = act.around;
        const { to, far, high } = act.arrow;
        project({ x: x + to * far, y: y + high, z }, at);
        arrowKey.draw(at.x, at.y);
      }
      if (!grip) return;
      project(grip.at, at);
      project(grip.root, root);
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
