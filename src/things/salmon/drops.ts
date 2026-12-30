import {
  Color,
  type InstancedMesh,
  Mesh,
  MeshStandardNodeMaterial,
  Object3D,
  OctahedronGeometry,
  Vector3,
} from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createCrowd } from '../../shared/many.ts';
import { clamp, dice, mix } from './numbers.ts';
import type { Burst, Kind } from './water.ts';

const MOST = 1500;
const GRAVITY = 11;
/** Clear water is white where it breaks, and every drop catches the light. */
const LOOK = { color: 0xf3fbfc, roughness: 0.16, glows: 0.34 };
const UP = new Vector3(0, 1, 0);

interface Spread {
  readonly count: number;
  /** The flattest drops and the steepest ones, in meters per second. */
  readonly up: readonly [number, number];
  readonly out: readonly [number, number];
  /** So large they are, and so far from the middle they begin. */
  readonly size: number;
  readonly edge: number;
}

const SPREADS: Readonly<Record<Kind, Spread>> = {
  splash: { count: 150, up: [1.2, 6.2], out: [2.5, 0.3], size: 0.03, edge: 0.22 },
  column: { count: 480, up: [1.5, 7.4], out: [2.3, 0.25], size: 0.023, edge: 0.37 },
  ripple: { count: 8, up: [0.8, 2], out: [0.8, 0.2], size: 0.026, edge: 0.05 },
  drips: { count: 2, up: [-0.4, 0.3], out: [0.27, 0], size: 0.028, edge: 0.11 },
};

/** The simplest ball, with soft light on it. In the game it is only a few pixels large. */
function createBall(): Mesh {
  const ball = new OctahedronGeometry(1);
  ball.setAttribute('normal', ball.getAttribute('position').clone());
  const { glows, ...look } = LOOK;
  const emissive = new Color(LOOK.color).multiplyScalar(glows);
  return new Mesh(ball, new MeshStandardNodeMaterial({ ...look, emissive }));
}

interface Drops {
  readonly view: InstancedMesh;
  draw(bursts: readonly Burst[], share: number): void;
}

/** Every drop of the lake that is in the air. */
export function createDrops(): Drops {
  const { view, clear, add } = createCrowd(createBall(), MOST);
  // Nobody sees the shadow of a drop.
  view.castShadow = view.receiveShadow = false;
  const one = new Object3D();
  const way = new Vector3();

  function fly({ kind, x, y, z, size, seed }: Burst, seconds: number): void {
    const { count, up, out, size: large, edge } = SPREADS[kind];
    const strong = Math.sqrt(size);
    for (let k = 0; k < count * size && view.count < MOST; k++) {
      const steep = dice(k, seed + 1);
      const rise = mix(...up, steep) * strong;
      const falls = rise - GRAVITY * seconds;
      const high = y + rise * seconds - (GRAVITY * seconds ** 2) / 2;
      if (high < -0.03 && falls < 0) continue;
      const fast = mix(...out, steep * 0.7 + dice(k, seed + 2) * 0.3) * strong;
      const angle = dice(k, seed + 3) * Math.PI * 2;
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      const away = edge * strong + fast * seconds;
      one.position.set(x + sin * away, high, z + cos * away);
      // The faster it flies, the longer it is.
      way.set(sin * fast, falls, cos * fast);
      const speed = way.length();
      one.quaternion.setFromUnitVectors(UP, way.divideScalar(speed));
      const own = large * (0.45 + 1.1 * dice(k, seed + 4) ** 3) * clamp(1.2 - seconds * 0.6, 0.3);
      one.scale.set(own, own * (1 + speed * 0.2), own);
      one.updateMatrix();
      add(one.matrix);
    }
  }

  return {
    view,
    draw(bursts, share) {
      clear();
      // If there is no room for all of them, the oldest ones are missing.
      for (const one of bursts) fly(one, (one.age + share) * STEP_SECONDS);
    },
  };
}
