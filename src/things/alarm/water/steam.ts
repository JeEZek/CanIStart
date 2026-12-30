import { attribute, mx_noise_float, smoothstep, uv, vec3 } from 'three/tsl';
import {
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
} from 'three/webgpu';
import { dice } from './dice.ts';

const WHITE = 0xffffff;
export const DUST = 0xd8c79a;
/** So many soft pieces there are at most. */
const MOST = 320;
/** The camera never turns, it always looks down by this angle. So the soft pieces look at it. */
const LOOKS_DOWN = -0.26;
/** The evening sun makes everything a little brighter than its colour. */
const LIT = { red: 1.5, green: 1.46, blue: 1.4 };

/** A cloud that begins somewhere, spreads and fades. */
export interface Cloud {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** So many pieces it has. */
  readonly count: number;
  /** How far it goes to all sides, and up. */
  readonly wide: number;
  readonly up: number;
  readonly size: number;
  readonly seconds: number;
  readonly colour?: number;
  readonly strong?: number;
  /** Not all at once: spread over so many seconds. */
  readonly lasts?: number;
  /** Clouds with different numbers do not look the same. */
  readonly seed?: number;
}

export interface Steam {
  readonly view: InstancedMesh;
  /** Before every picture. */
  clear(): void;
  /** `age` counts the seconds since the cloud has begun. */
  puff(age: number, cloud: Cloud): void;
  /** After all of them. */
  lay(): void;
}

/** A ball of steam on a flat piece: uneven, bright on the side of the sun, and without edges. */
function createLook(): MeshBasicNodeMaterial {
  const look = attribute<'vec4'>('look', 'vec4');
  const at = uv().sub(0.5).mul(2);
  const place = vec3(at.mul(1.5), attribute<'float'>('own', 'float'));
  const large = mx_noise_float(place).mul(0.32);
  const uneven = large.add(mx_noise_float(place.mul(2.3)).mul(0.16));
  const far = at.length().add(uneven);
  const high = far.mul(far).oneMinus().max(0.02).sqrt();
  const light = at.x.mul(-0.72).add(at.y.mul(0.5)).add(high.mul(0.42)).sub(uneven.mul(0.7));
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  material.colorNode = look.rgb.mul(light.max(0).mul(0.95).add(0.62));
  material.opacityNode = smoothstep(1, 0.1, far).mul(look.a);
  return material;
}

/** Soft steam and dust without edges. All of it is one draw call. */
export function createSteam(): Steam {
  const look = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  const own = new Float32Array(MOST).map((_, i) => dice(i) * 40);
  const shape = new PlaneGeometry(2, 2)
    .setAttribute('look', look.setUsage(DynamicDrawUsage))
    .setAttribute('own', new InstancedBufferAttribute(own, 1));
  const view = new InstancedMesh(shape, createLook(), MOST);
  // After the water, which is a little transparent too.
  view.renderOrder = 5;
  view.frustumCulled = false;

  const empty = { x: 0, y: 0, z: 0, size: 0, strong: 0, colour: WHITE, turn: 0 };
  const bits = Array.from({ length: MOST }, () => ({ ...empty }));
  const piece = new Object3D();
  const colour = new Color();
  let count = 0;
  return {
    view,
    clear() {
      count = 0;
      view.visible = false;
    },
    puff(age, cloud) {
      const { seconds, seed = 0, strong = 0.6, lasts = 0 } = cloud;
      if (age <= 0 || age > seconds * 1.3 + lasts) return;
      for (let i = 0; i < cloud.count; i++) {
        const born = dice(i + seed * 31 + 7) * lasts;
        const part = (age - born) / (seconds * (0.65 + 0.6 * dice(i * 3 + seed)));
        if (part <= 0 || part >= 1) continue;
        const bit = bits[count];
        if (!bit) return;
        count++;
        const gone = 1 - (1 - part) ** 3;
        const around = (i / cloud.count) * Math.PI * 2 + dice(i + seed) * 0.9;
        const reach = cloud.wide * (0.35 + 0.75 * dice(i * 5 + seed)) * gone;
        const size = cloud.size * (0.55 + 0.75 * dice(i * 11 + seed)) * (0.45 + 0.75 * gone);
        bit.x = cloud.x + Math.cos(around) * reach;
        bit.y = cloud.y + cloud.up * gone * (0.3 + 0.9 * dice(i * 7 + seed)) + size * 0.45;
        bit.z = cloud.z + Math.sin(around) * reach;
        bit.size = size;
        bit.strong = strong * Math.min(1, part * 9) * (1 - part) ** 1.3;
        bit.colour = cloud.colour ?? WHITE;
        bit.turn = dice(i * 13 + seed) * 6.28 + part * 0.7;
      }
    },
    lay() {
      if (count === 0) return;
      // Whatever is farther away comes first. The ones that are not used stay at the end.
      bits.forEach((bit, i) => {
        if (i >= count) bit.z = Number.POSITIVE_INFINITY;
      });
      bits.sort((one, other) => one.z - other.z);
      bits.forEach(({ x, y, z, size, strong, colour: tone, turn }, i) => {
        if (i >= count) return;
        piece.position.set(x, y, z);
        piece.rotation.set(LOOKS_DOWN, 0, turn);
        piece.scale.setScalar(size);
        piece.updateMatrix();
        view.setMatrixAt(i, piece.matrix);
        const { r, g, b } = colour.set(tone);
        look.setXYZW(i, r * LIT.red, g * LIT.green, b * LIT.blue, strong);
      });
      view.count = count;
      view.visible = true;
      view.instanceMatrix.needsUpdate = look.needsUpdate = true;
    },
  };
}
