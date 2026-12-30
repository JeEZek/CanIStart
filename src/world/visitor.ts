import { type Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import type { Act } from '../core/act.ts';
import type { Grasp } from '../core/grab.ts';
import type { Walker } from '../core/walk.ts';
import { hands } from '../shared/hands.ts';
import type { Figure } from './models/figure.ts';
import { createBones } from './visitor/bones.ts';
import { createFright } from './visitor/fright.ts';
import { createMood } from './visitor/mood.ts';

/** Brighter than his pullover. */
const PAINT = 0x35b5ff;
/** Where the tip of his nose is, from the joint of his head. */
const NOSE = { y: 0.1, z: 0.142, radius: 0.034 };

interface VisitorView {
  readonly view: Group;
  /** The blue paint on his nose. Only visible from the front. */
  readonly nose: Mesh;
  /** Shows the visitor between two steps of the game. If he `wonders`, he scratches his head. An `act` moves him. */
  draw(
    before: Walker,
    now: Walker,
    share: number,
    seconds: number,
    wonders: boolean,
    grasp: Grasp,
    act?: Act | null,
  ): void;
}

/** The person who came to the site, about 1 high. He looks along Z. */
export function createVisitor(figure: Figure): VisitorView {
  const { view } = figure;
  const nose = new Mesh(
    new SphereGeometry(NOSE.radius, 12, 6),
    new MeshStandardMaterial({ color: PAINT, roughness: 0.35 }),
  );
  nose.position.set(0, NOSE.y, NOSE.z);
  const { head, handL, handR } = figure.bones(['head', 'handL', 'handR']);
  head.add(nose);
  const frighten = createFright(head);
  const right = new Vector3();
  const show = createBones(figure);
  const mood = createMood();
  return {
    view,
    nose,
    draw(before, now, share, seconds, wonders, grasp, act = null) {
      view.position.set(
        before.x + (now.x - before.x) * share,
        before.y + (now.y - before.y) * share,
        before.z + (now.z - before.z) * share,
      );
      view.rotation.y = now.turn;
      const pose = mood.pose(before, now, share, seconds, wonders, grasp, act);
      show(pose);
      frighten(pose.fright, seconds);
      handL.getWorldPosition(hands).lerp(handR.getWorldPosition(right), 0.5);
    },
  };
}
