import { type Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three/webgpu';
import { RUN_SPEED, type Walker } from '../core/walk.ts';
import type { Figure } from './models/figure.ts';
import { createBones } from './visitor/bones.ts';
import { fly, run, stand, wonder } from './visitor/moves.ts';
import { createPose, mixPose } from './visitor/pose.ts';

/** One step of his legs is so long. */
const STEP_LENGTH = 0.7;
/** Brighter than his pullover. */
const PAINT = 0x35b5ff;
/** Where the tip of his nose is, from the joint of his head. */
const NOSE = { y: 0.1, z: 0.142, radius: 0.034 };

interface VisitorView {
  readonly view: Group;
  /** The blue paint on his nose. Only visible from the front. */
  readonly nose: Mesh;
  /** Shows the visitor between two steps of the game. If he `wonders`, he scratches his head. */
  draw(before: Walker, now: Walker, share: number, seconds: number, wonders: boolean): void;
}

/** The person who came to the site, about 1 high. He looks along Z. */
export function createVisitor(figure: Figure): VisitorView {
  const { view } = figure;
  const nose = new Mesh(
    new SphereGeometry(NOSE.radius, 12, 6),
    new MeshStandardMaterial({ color: PAINT, roughness: 0.35 }),
  );
  nose.position.set(0, NOSE.y, NOSE.z);
  figure.bones(['head']).head.add(nose);
  const show = createBones(figure);
  const shown = createPose();
  const other = createPose();
  return {
    view,
    nose,
    draw(before, now, share, seconds, wonders) {
      view.position.set(
        before.x + (now.x - before.x) * share,
        before.y + (now.y - before.y) * share,
        before.z + (now.z - before.z) * share,
      );
      view.rotation.y = now.turn;
      const way = before.way + (now.way - before.way) * share;
      const speed = Math.min(1, Math.hypot(now.speedX, now.speedZ) / RUN_SPEED);
      const isInTheAir = now.rise !== 0;
      stand(shown, seconds);
      run(other, (way / STEP_LENGTH) * Math.PI);
      mixPose(shown, other, speed);
      if (isInTheAir) fly(shown, now.rise, seconds);
      else if (wonders) wonder(shown, seconds);
      show(shown);
    },
  };
}
