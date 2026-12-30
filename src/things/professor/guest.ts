import type { Act, Deed } from '../../core/act.ts';
import { arc, smooth } from '../../core/curves.ts';
import type { Wish } from '../../core/input.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { RUN_SPEED, type Walker } from '../../core/walk.ts';
import { WANTS } from './haul.ts';
import { coveredAt, markAt, placeOf } from './lying.ts';
import { FACE } from './outline.ts';
import { isFree, type Spot, TURN } from './places.ts';
import { wayTo } from './swing.ts';
import { bounceAt, SLAM, YANK } from './wayDown.ts';

/** What the fall of the board does with the visitor. */
export interface Guest {
  readonly fate: 'looks up' | 'is caught' | 'looks out' | 'leaps out' | 'is blown';
  /** For so many steps. */
  readonly steps: number;
  readonly from: Walker;
  readonly to: Spot & { readonly turn: number };
  readonly act: Act;
}

/** From this step on nobody gets away any more who is under the board. */
export const CAUGHT = SLAM - 12;
/** Under the board he looks up at it. Then he turns around to the camera, so that everybody sees his fright. */
const TO_BOARD = TURN + Math.PI;
const TO_US = 0;
const TURNS = { at: SLAM - 24, calm: 0.17, hasty: 0.3 };
/** Whoever has jumped comes down so far in every step. */
const DROPS = 0.1;
/** So long he looks out of the hole, and after so many steps he may leave it. With a hop, if he wants to go somewhere. */
const LOOKS = { steps: 104, least: 30, hop: 4.2 };
/** In so many steps he is in the middle of the paper face when he steps on it. It is so large for his feet, and so high. */
const PAPER = { steps: 7, radius: FACE.radius * 0.7, high: 0.42 };
/** Otherwise he leaps out by himself, over the hat to the ground, so high. At the end he may run on. */
const LEAPS = { to: { across: -0.6, up: 3.85 }, high: 0.85, steps: 32, free: 0.6 };
/**
 * Whoever stands so near beside the board feels the wind. It pushes him so far, and at least so far away from the edge.
 * First he slides, and then he only leans against it. Whoever runs faster is not blown away, he is gone.
 */
const WIND = { reaches: 2, far: 1.3, least: 0.7, steps: 52, slides: 30, fast: 2.5 };
/** It comes from the part of the board that is nearest to him, but not from its ends. */
const BLOWS = { low: 1.1, high: 1.55 };

function begin(fate: Guest['fate'], deed: Deed, from: Walker, to: Guest['to']): Guest {
  const walker = { ...from, speedX: 0, speedZ: 0, rise: 0 };
  return { fate, steps: 0, from, to, act: { deed, walker, part: 0 } };
}

const inTheHole = { ...placeOf(FACE), turn: TO_US };

/** The board tips over. He stares up at it, and nobody notices that he slides to where its face comes down. */
export const pullHim = (visitor: Walker): Guest =>
  begin('looks up', 'cowers', visitor, { ...inTheHole, turn: TO_BOARD });

/** Whoever is under the board now goes through its face. */
export const catchHim = (visitor: Walker): Guest | null =>
  coveredAt(visitor) < 0 ? null : begin('is caught', 'cowers', visitor, inTheHole);

/** The board comes down right in front of somebody's nose. */
export function blowHim(visitor: Walker): Guest | null {
  const covered = coveredAt(visitor);
  const runs = Math.hypot(visitor.speedX, visitor.speedZ);
  if (covered >= 0 || covered < -WIND.reaches || runs > WIND.fast) return null;
  const up = Math.min(BLOWS.high, Math.max(BLOWS.low, markAt(visitor).up));
  const middle = placeOf({ across: FACE.across, up });
  const awayX = visitor.x - middle.x;
  const awayZ = visitor.z - middle.z;
  const far = Math.max(WIND.least + covered, WIND.far * (1 + covered / WIND.reaches));
  const part = far / Math.hypot(awayX, awayZ);
  const goal = { x: visitor.x + awayX * part, z: visitor.z + awayZ * part };
  // Nobody is pushed into something. Then he rather stays where he is.
  const { x, z } = isFree(goal) ? goal : visitor;
  return begin('is blown', 'braces', visitor, { x, z, turn: Math.atan2(-awayX, -awayZ) });
}

/** Whoever has run away can still step on the paper face, and it does not carry him. */
export function dropHim(visitor: Walker): Guest | null {
  const { across, up } = markAt(visitor);
  const isOnIt = Math.hypot(across - FACE.across, up - FACE.up) < PAPER.radius;
  return isOnIt && visitor.y <= PAPER.high ? begin('looks out', 'peeks', visitor, inTheHole) : null;
}

/** One step of him, or null when it is over and he is on his own again. `isAway` says that he wants to run away. */
export function moveOn(guest: Guest, fallen: number, wish: Wish, isAway: boolean): Guest | null {
  const { fate, from, to, act } = guest;
  const { walker } = act;
  const steps = guest.steps + 1;
  const show = (part: number, now: Partial<Walker>): Guest => ({
    ...guest,
    steps,
    act: { ...act, part, walker: { ...walker, ...now } },
  });
  /** So much of his way he has gone. */
  const moved = (part: number, turning: number, turn = to.turn) => ({
    x: from.x + (to.x - from.x) * part,
    y: Math.max(0, walker.y - DROPS),
    z: from.z + (to.z - from.z) * part,
    turn: walker.turn + wayTo(walker.turn, turn) * turning,
  });

  switch (fate) {
    case 'looks up': {
      if (isAway) return null;
      const now = moved(smooth(fallen / CAUGHT), TURNS.calm, fallen < TURNS.at ? TO_BOARD : TO_US);
      // So fast he staggers there: his feet have to go along.
      const speedX = (now.x - walker.x) / STEP_SECONDS;
      const speedZ = (now.z - walker.z) / STEP_SECONDS;
      return show(Math.max(0, fallen - YANK) / (CAUGHT - YANK), { ...now, speedX, speedZ });
    }
    case 'is caught':
      if (fallen >= SLAM)
        return begin('looks out', 'peeks', { ...walker, ...moved(1, 1) }, inTheHole);
      return show(1, moved(smooth(steps / (steps + SLAM - fallen)), TURNS.hasty));
    case 'looks out': {
      if (walker.rise > 0) return null;
      const isLeaving = steps > LOOKS.steps || (isAway && steps > LOOKS.least);
      if (!isLeaving) {
        const now = moved(smooth(steps / PAPER.steps), TURNS.hasty);
        // The board takes him along when it bounces.
        const y = Math.max(now.y, FACE.up * bounceAt(fallen));
        return show(steps / LOOKS.steps, { ...now, y });
      }
      const isGoing = wish.jump || Math.hypot(wish.right, wish.ahead) >= WANTS;
      if (!isGoing)
        return begin('leaps out', 'flies', walker, { ...placeOf(LEAPS.to), turn: TO_US });
      const speedX = wish.right * RUN_SPEED;
      const speedZ = -wish.ahead * RUN_SPEED;
      return show(act.part, { speedX, speedZ, rise: LOOKS.hop });
    }
    case 'leaps out': {
      const part = steps / LEAPS.steps;
      if (part > 1 || (isAway && part > LEAPS.free)) return null;
      return show(0, { ...moved(part, 0), y: LEAPS.high * arc(part) });
    }
    case 'is blown': {
      if (steps > WIND.steps || (isAway && steps > WIND.slides)) return null;
      const left = 1 - Math.min(1, steps / WIND.slides);
      const leans = 1 - smooth((steps - WIND.slides) / (WIND.steps - WIND.slides));
      return show(leans, moved(1 - left ** 2, TURNS.hasty));
    }
  }
}
