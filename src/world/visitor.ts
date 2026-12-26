import { Group, type Mesh } from 'three/webgpu';
import { RUN_SPEED, type Walker } from '../core/walk.ts';
import { buildBlocks } from '../shared/blocks.ts';
import { BLUE, DARK_GREY, INK, SKIN, WHITE, YELLOW } from '../shared/colours.ts';

const STEP_LENGTH = 0.55;
const SWING = 0.75;
/** Brighter than his pullover. */
const PAINT = 0x35b5ff;

interface VisitorView {
  readonly view: Group;
  /** The blue paint on his nose. Only visible from the front. */
  readonly nose: Mesh;
  /** Shows the visitor between two steps of the game. If he `wonders`, he scratches his head, and the seconds move his hand. */
  draw(before: Walker, now: Walker, share: number, wonders: number | null): void;
}

function limb(x: number, y: number, long: number, colour: number, end: number): Group {
  const group = new Group();
  group.position.set(x, y, 0);
  const blocks = buildBlocks([
    { size: [0.13, long, 0.14], at: [0, -long, 0], colour },
    { size: [0.15, 0.09, 0.24], at: [0, -long - 0.02, 0.04], colour: end },
  ]);
  // Nobody misses the shadow of an arm, but it would be one more draw call.
  blocks.castShadow = false;
  group.add(blocks);
  return group;
}

/** The person who came to the site: a few boxes about 1 high, he looks along Z. */
export function createVisitor(): VisitorView {
  const body = new Group();
  body.add(
    buildBlocks([
      { size: [0.36, 0.36, 0.24], at: [0, 0.3, 0], colour: BLUE },
      { size: [0.36, 0.3, 0.34], at: [0, 0.67, 0], colour: SKIN },
      { size: [0.42, 0.14, 0.4], at: [0, 0.89, -0.02], colour: INK },
      { size: [0.42, 0.22, 0.14], at: [0, 0.71, -0.15], colour: INK },
      { size: [0.05, 0.07, 0.02], at: [-0.08, 0.77, 0.17], colour: INK },
      { size: [0.05, 0.07, 0.02], at: [0.08, 0.77, 0.17], colour: INK },
      { size: [0.28, 0.28, 0.14], at: [0, 0.34, -0.19], colour: YELLOW },
    ]),
  );
  const legs = [limb(-0.09, 0.32, 0.3, DARK_GREY, WHITE), limb(0.09, 0.32, 0.3, DARK_GREY, WHITE)];
  const arms = [limb(-0.245, 0.62, 0.26, BLUE, SKIN), limb(0.245, 0.62, 0.26, BLUE, SKIN)];
  const nose = buildBlocks([{ size: [0.14, 0.11, 0.12], at: [0, 0.69, 0.21], colour: PAINT }]);
  nose.visible = false;
  body.add(...legs, ...arms, nose);
  const view = new Group();
  view.add(body);

  return {
    view,
    nose,
    draw(before, now, share, wonders) {
      const x = before.x + (now.x - before.x) * share;
      const y = before.y + (now.y - before.y) * share;
      const z = before.z + (now.z - before.z) * share;
      const way = before.way + (now.way - before.way) * share;
      const speed = Math.min(1, Math.hypot(now.speedX, now.speedZ) / RUN_SPEED);
      const isInTheAir = now.rise !== 0;
      const phase = Math.sin((way / STEP_LENGTH) * Math.PI) * SWING * speed;
      view.position.set(x, y, z);
      view.rotation.y = now.turn;
      body.rotation.x = 0.16 * speed;
      body.position.y = Math.abs(phase) * 0.06;
      legs.forEach((leg, i) => {
        leg.rotation.x = isInTheAir ? (i ? 0.7 : -0.5) : i ? phase : -phase;
      });
      arms.forEach((arm, i) => {
        arm.rotation.x = isInTheAir ? -2.4 : i ? -phase : phase;
        arm.rotation.z = isInTheAir ? (i ? 0.4 : -0.4) : 0;
      });
      if (wonders !== null) arms[0]?.rotation.set(-2.9, 0, 0.18 + Math.sin(wonders * 14) * 0.12);
    },
  };
}
