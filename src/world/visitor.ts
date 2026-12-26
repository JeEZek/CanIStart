import { type Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three/webgpu';
import { RUN_SPEED, type Walker } from '../core/walk.ts';
import type { Figure } from './models/figure.ts';

const STEP_LENGTH = 0.55;
const SWING = 0.75;
/** Brighter than his pullover. */
const PAINT = 0x35b5ff;
/** Where the tip of his nose is, from the joint of his head. */
const NOSE = { y: 0.1, z: 0.142, radius: 0.034 };

interface VisitorView {
  readonly view: Group;
  /** The blue paint on his nose. Only visible from the front. */
  readonly nose: Mesh;
  /** Shows the visitor between two steps of the game. If he `wonders`, he scratches his head, and the seconds move his hand. */
  draw(before: Walker, now: Walker, share: number, wonders: number | null): void;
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
  // His knees and elbows stay straight for now.
  const { hips, thighL, thighR, armL, armR } = figure.bones([
    'hips',
    'thighL',
    'thighR',
    'armL',
    'armR',
  ]);
  const legs = [thighR, thighL];
  const arms = [armR, armL];
  const stands = hips.position.y;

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
      hips.rotation.x = 0.16 * speed;
      hips.position.y = stands + Math.abs(phase) * 0.06;
      legs.forEach((leg, i) => {
        leg.rotation.x = isInTheAir ? (i ? 0.7 : -0.5) : i ? phase : -phase;
      });
      arms.forEach((arm, i) => {
        arm.rotation.x = isInTheAir ? -2.4 : i ? -phase : phase;
        arm.rotation.z = isInTheAir ? (i ? 0.4 : -0.4) : 0;
      });
      if (wonders !== null) armR.rotation.set(-2.9, 0, 0.18 + Math.sin(wonders * 14) * 0.12);
    },
  };
}
