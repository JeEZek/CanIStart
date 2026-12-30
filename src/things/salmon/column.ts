import { attribute, mix, mx_noise_float, sin, smoothstep, uv, varying, vec3 } from 'three/tsl';
import { DoubleSide, type Mesh, MeshBasicNodeMaterial, type Node } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { clamp, part } from './numbers.ts';
import { angle, createRings, EVENING, lit, way } from './rings.ts';
import type { Burst } from './water.ts';

const FINE = { around: 44, along: 16 };
const MOST = 12;
/** In seconds: it shoots up, stands for a moment, falls down again, and is torn while it falls. */
const LIVES = { rises: 0.19, stands: 0.3, falls: 0.8, torn: 0.92, long: 0.95 };
/** As high as this, and so wide, at last a little wider. */
const SIZE = { high: 1.5, wide: 0.5, more: 0.26 };
/** Around the column stands a second one, lower and wider, and torn from the beginning. */
const VEIL = { high: 0.74, wide: 1.32, torn: 0.2, seed: 5.3 };

const noise = (place: Node<'vec3'>) => mx_noise_float(place).mul(0.5).add(0.5);

/** White water that shoots up in many jets, with darker streaks in it. Its upper edge is torn. */
function createLook(): MeshBasicNodeMaterial {
  /** Where it is, how high it is, and how wide. */
  const spot = attribute<'vec4'>('spot', 'vec4');
  /** How much of it is torn already, a number that makes it different from all others, and its age in seconds. */
  const look = attribute<'vec4'>('look', 'vec4');
  const [torn, seed, seconds] = [look.x, look.y, look.z];
  const up = uv().y;
  const jets = sin(angle.mul(3).add(seed))
    .mul(0.09)
    .add(sin(angle.mul(7).add(seed.mul(2.3))).mul(0.06))
    .add(0.92);
  const ribs = sin(angle.mul(9).add(seed))
    .mul(0.07)
    .add(sin(angle.mul(16).sub(seed.mul(1.7))).mul(0.05))
    .add(1);
  const foot = smoothstep(0, 0.3, up).oneMinus().mul(0.75);
  const crown = smoothstep(0.55, 1, up).mul(0.3);
  const far = spot.w.mul(foot.add(crown).add(0.72)).mul(ribs);
  const high = up.mul(spot.z).mul(mix(1, jets, up));

  const material = new MeshBasicNodeMaterial({ transparent: true, side: DoubleSide });
  material.depthWrite = false;
  material.positionNode = vec3(
    spot.x.add(way.x.mul(far)),
    high.add(0.01),
    spot.y.add(way.y.mul(far)),
  );
  // The water runs up in long streaks.
  const runs = high.mul(1.2).sub(seconds.mul(2.4)).add(seed);
  const place = varying(vec3(way.x.mul(2.6), runs, way.y.mul(2.6)));
  const fine = noise(place.mul(vec3(3.1, 2.3, 3.1)));
  const finest = noise(place.mul(vec3(8.3, 6.1, 8.3)));
  const grain = noise(place).mul(0.45).add(fine.mul(0.45)).add(finest.mul(0.4));
  // The camera always looks from the front, so the left and the right edge are where the water is thin.
  const thin = smoothstep(0, 0.55, varying(way.y.abs())).oneMinus().mul(0.45);
  const solid = up.oneMinus().mul(1.1).add(grain).sub(thin).sub(varying(torn).mul(2));
  const foam = smoothstep(0, 0.13, up.add(fine.mul(0.1)));
  material.opacityNode = smoothstep(0.5, 0.74, solid).mul(foam);
  const white = smoothstep(0.42, 0.74, grain);
  const bright = mix(EVENING.shady, EVENING.sunny, lit).mul(finest.mul(0.4).add(0.82));
  material.colorNode = mix(mix(EVENING.deep, EVENING.shady, 0.4), bright, white);
  return material;
}

interface Columns {
  readonly view: Mesh;
  draw(bursts: readonly Burst[], share: number): void;
}

/** Whatever falls in here disappears behind a column of water. */
export function createColumns(): Columns {
  const { view, spot, look, clear, add } = createRings(createLook(), MOST, FINE.around, FINE.along);
  return {
    view,
    draw(bursts, share) {
      clear();
      for (const { kind, x, z, seed, age } of bursts) {
        const seconds = (age + share) * STEP_SECONDS;
        if (kind !== 'column' || seconds > LIVES.long) continue;
        const rises = 1 - (1 - clamp(seconds / LIVES.rises)) ** 2.2;
        const falls = part(seconds, LIVES.stands, LIVES.falls) ** 1.6;
        const torn = part(seconds, LIVES.stands, LIVES.torn);
        const high = SIZE.high * rises * (1 - 0.8 * falls);
        const wide = SIZE.wide + SIZE.more * falls;
        const [column, veil] = [add(), add()];
        spot.setXYZW(column, x, z, high, wide);
        look.setXYZW(column, torn, seed, seconds, 0);
        spot.setXYZW(veil, x, z, high * VEIL.high, wide * VEIL.wide);
        look.setXYZW(veil, VEIL.torn + torn, seed + VEIL.seed, seconds, 0);
      }
    },
  };
}
