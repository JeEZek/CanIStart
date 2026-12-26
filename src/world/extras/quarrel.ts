import { Group, type Object3D } from 'three/webgpu';
import { arc, closer, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { createBubble } from '../../shared/bubble.ts';
import type { Models } from '../../shared/model.ts';
import type { Extra } from './contract.ts';
import { createCrab } from './crab.ts';
import { createPython } from './python.ts';
import { CRAB, PYTHON } from './texts.ts';

/** How near the visitor has to be, so that the python comes out and so that both ask him to decide. */
const COMES_OUT = 10;
const DECIDES = 2.2;
/** Half of the way between the two. */
const APART = 1.3;
/** How far both turn towards each other. Their faces still show to the camera. */
const TURNED = 1;
/** A round begins with a breath, then they shout in turn, each time a little shorter. All in steps. */
const BREATH = 110;
const SHOUTS = [66, 60, 54, 48, 43, 39, 36, 34];
/** Who shouts in every step after the breath. */
const TURNS = SHOUTS.flatMap((length, i) => Array<string[]>(length).fill(i % 2 ? PYTHON : CRAB));
const BOTH_SHOUT = 70;
const RISES = 45;
const HOP = { steps: 20, high: 0.28 };
const HIDDEN = 2.3;

/** One of the two: turns, hops when he begins to shout, and has his own bubble. */
function createVoice(words: readonly string[], x: number, high: number, body: Object3D) {
  const bubble = createBubble(words);
  bubble.view.name = words.join(' ');
  bubble.view.position.set(x, high, 0);
  const home = -Math.sign(x) * TURNED;
  let since = 0;
  let loud = 0;
  return {
    words: bubble.view,
    /** From 0 to 1. */
    get loud() {
      return loud;
    },
    step(isLoud: boolean, visitor: Walker | null) {
      const isHopping = since > 0 && since < HOP.steps;
      since = isLoud || isHopping ? Math.min(HOP.steps, since + 1) : 0;
      loud = closer(loud, Number(isLoud));
      const turn = visitor ? Math.atan2(visitor.x - x, visitor.z) : home;
      body.rotation.y = closer(body.rotation.y, turn);
      bubble.step(isLoud);
    },
    draw(low: number) {
      body.position.y = arc(since / HOP.steps) * HOP.high - low;
      bubble.draw();
    },
  };
}

/** A crab and a python quarrel about the best language. Who comes close is asked to decide. */
export function createQuarrel({ quarrel }: Models): Extra {
  const crab = createCrab(quarrel, -APART);
  const python = createPython(quarrel);
  const crabVoice = createVoice(CRAB, -APART, 1.8, crab.body);
  const pythonVoice = createVoice(PYTHON, APART, 2.2, python.body);
  let steps = 0;
  let out = 0;
  let pace = BREATH / 2;
  let both = 0;
  let wasRising = false;
  return {
    view: new Group().add(quarrel.view, crabVoice.words, pythonVoice.words),
    obstacles: [
      ...[-APART, APART].map((x) => ({ x, z: 0, radius: 0.6 })),
      { x: -2.45, z: -0.75, radius: 0.45 },
    ],
    step(visitor) {
      steps++;
      const away = Math.hypot(visitor.x, visitor.z);
      const isAsked = away < DECIDES;
      out = Math.min(1, Math.max(0, out + (away < COMES_OUT ? 1 : -1) / RISES));
      pace = isAsked || out < 1 ? BREATH / 2 : (pace + 1) % (BREATH + TURNS.length);
      const isRising = visitor.rise > 0;
      both = isAsked && isRising && !wasRising ? BOTH_SHOUT : Math.max(0, both - 1);
      wasRising = isRising;
      const loud = TURNS[pace - BREATH];
      const judge = isAsked ? visitor : null;
      crabVoice.step(both > 0 || loud === CRAB, judge);
      pythonVoice.step(both > 0 || loud === PYTHON, judge);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      crab.draw(now, crabVoice.loud);
      python.draw(now, pythonVoice.loud);
      crabVoice.draw(0);
      pythonVoice.draw((1 - smooth(out)) * HIDDEN);
    },
  };
}
