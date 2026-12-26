import { type InstancedMesh, Object3D, Sphere, Vector3 } from 'three/webgpu';
import { buildBlocks, pair } from '../../shared/blocks.ts';
import { FIR, INK, MINT, RED, YELLOW } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';

/** So many boxes lie on the grass, so many stand up, and how high they reach. */
const LYING = 8;
const STANDING = 10;
const TALL = 1.45;

const buildHead = () =>
  buildBlocks([
    { size: [0.56, 0.3, 0.6], at: [0, 0.12, 0.1], colour: FIR },
    { size: [0.5, 0.1, 0.54], at: [0, 0.03, 0.1], colour: YELLOW },
    { size: [0.06, 0.03, 0.3], at: [0, 0.1, 0.5], colour: RED },
    ...pair([
      { size: [0.2, 0.22, 0.2], at: [0.2, 0.32, 0.26], colour: YELLOW },
      { size: [0.08, 0.18, 0.04], at: [0.18, 0.33, 0.37], colour: INK },
      { size: [0.3, 0.06, 0.1], at: [0.19, 0.55, 0.3], colour: INK, turn: [0, 0, 0.35] },
    ]),
  ]);

/** One box of the python, with a stripe and a yellow belly. */
const buildLink = () =>
  buildBlocks([
    { size: [0.34, 0.14, 0.34], at: [0, -0.1, 0], colour: FIR },
    { size: [0.35, 0.07, 0.35], at: [0, 0.03, -0.01], colour: MINT },
    { size: [0.22, 0.2, 0.04], at: [0, -0.1, 0.17], colour: YELLOW },
  ]);

/** A chain of boxes: the first ones lie in a ring, the others stand up and sway. */
export function createChain() {
  const links: InstancedMesh = repeat(buildLink(), LYING + STANDING);
  // They stay close together, so they need not be drawn when nobody looks at them.
  links.boundingSphere = new Sphere(new Vector3(0, TALL / 2, 0), TALL);
  links.frustumCulled = true;
  const place = new Object3D();
  const upright = new Object3D();
  place.scale.set(1, 1.9, 0.8);
  for (let i = 0; i < LYING; i++) {
    const angle = (i / LYING) * Math.PI * 2;
    place.position.set(Math.sin(angle) * 0.42, 0.14, Math.cos(angle) * 0.42 - 0.1);
    place.rotation.set(0, angle + Math.PI, Math.PI / 2);
    place.updateMatrix();
    links.setMatrixAt(i, place.matrix);
  }
  const head = buildHead();
  return {
    parts: [links, head],
    draw(now: number) {
      for (let i = 0; i < STANDING; i++) {
        const part = i / (STANDING - 1);
        const bend = Math.sin(part * 4.5 - now * 1.6) * 0.16 * part;
        upright.position.set(bend, 0.15 + part * (TALL - 0.15), 0);
        upright.updateMatrix();
        links.setMatrixAt(LYING + i, upright.matrix);
      }
      links.instanceMatrix.needsUpdate = true;
      // The last box carries the head.
      head.position.copy(upright.position);
    },
  };
}
