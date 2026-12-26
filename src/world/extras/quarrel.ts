import { Group, type Mesh } from 'three/webgpu';
import { arc, closer, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { createBubble } from '../../shared/bubble.ts';
import type { Extra } from './contract.ts';
import { buildAnchor, buildClaws, buildCrab } from './crab.ts';
import { createChain } from './python.ts';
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
function createVoice(words: readonly string[], x: number, high: number, parts: readonly Mesh[]) {
  const body = new Group().add(...parts);
  const bubble = createBubble(words);
  bubble.view.name = words.join(' ');
  bubble.view.position.set(x, high, 0);
  const home = -Math.sign(x) * TURNED;
  body.position.x = x;
  let since = 0;
  return {
    body,
    words: bubble.view,
    step(isLoud: boolean, visitor: Walker | null) {
      const isHopping = since > 0 && since < HOP.steps;
      since = isLoud || isHopping ? Math.min(HOP.steps, since + 1) : 0;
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
export function createQuarrel(): Extra {
  const claws = buildClaws();
  claws.position.y = 0.5;
  const chain = createChain();
  const anchor = buildAnchor();
  anchor.position.set(-2.45, 0, -0.75);
  const crab = createVoice(CRAB, -APART, 1.8, [buildCrab(), claws]);
  const python = createVoice(PYTHON, APART, 2.2, chain.parts);
  let steps = 0;
  let out = 0;
  let pace = BREATH / 2;
  let both = 0;
  let wasRising = false;
  return {
    view: new Group().add(anchor, crab.body, crab.words, python.body, python.words),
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
      crab.step(both > 0 || loud === CRAB, judge);
      python.step(both > 0 || loud === PYTHON, judge);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      claws.rotation.z = Math.sin(now * 2.2) * 0.07;
      python.body.visible = out > 0;
      if (out > 0) chain.draw(now);
      crab.draw(0);
      python.draw((1 - smooth(out)) * HIDDEN);
    },
  };
}
