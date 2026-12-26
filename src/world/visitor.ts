import { Group } from 'three/webgpu';
import { RUN_SPEED, type Walker } from '../core/walk.ts';
import { buildBlocks } from '../shared/blocks.ts';
import { BLUE, INK, SKIN, YELLOW } from '../shared/colours.ts';

interface VisitorView {
  readonly view: Group;
  /** Shows the visitor between two steps of the game. */
  draw(before: Walker, now: Walker, share: number): void;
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
  const view = new Group();
  view.add(body);

  return {
    view,
    draw(before, now, share) {
      const x = before.x + (now.x - before.x) * share;
      const z = before.z + (now.z - before.z) * share;
      const speed = Math.min(1, Math.hypot(now.speedX, now.speedZ) / RUN_SPEED);
      view.position.set(x, 0, z);
      view.rotation.y = now.turn;
      body.rotation.x = 0.16 * speed;
    },
  };
}
