import { attribute, smoothstep, uv } from 'three/tsl';
import {
  InstancedBufferAttribute,
  type InstancedMesh,
  Mesh,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  Vector3,
} from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { createCrowd } from '../../shared/many.ts';

const PUFFS = 60;
const COLOUR = 0xe7d3ab;
/** How much a puff hides at most. */
const THICK = 0.55;
/** It opens quickly, floats up a little, and the air slows it down. */
const LIVES = { seconds: 0.8, small: 0.45, rises: 0.35, slows: 3.5 };
/** The camera looks down a little, and every puff looks at it. */
const TILT = -0.25;
const LONG_AGO = -100;

export interface Dust {
  readonly view: InstancedMesh;
  /** A little cloud flies up here with this speed. `size` is how wide it gets, in meters. */
  puff(from: Vector3, speed: Vector3, size: number, now: number): void;
  draw(now: number): void;
}

/** Soft clouds of dust. The oldest one makes room for the next. */
export function createDust(): Dust {
  const shape = new PlaneGeometry(1, 1);
  const paint = new MeshBasicNodeMaterial({ color: COLOUR, transparent: true, depthWrite: false });
  // Every copy knows for itself how much one still sees of it.
  const seen = new InstancedBufferAttribute(new Float32Array(PUFFS), 1);
  shape.setAttribute('seen', seen);
  const soft = smoothstep(0.05, 0.5, uv().sub(0.5).length()).oneMinus();
  paint.opacityNode = soft.mul(attribute<'float'>('seen', 'float')).mul(THICK);
  const crowd = createCrowd(new Mesh(shape, paint), PUFFS);
  crowd.view.castShadow = crowd.view.receiveShadow = false;

  const all = Array.from({ length: PUFFS }, () => ({
    from: new Vector3(),
    speed: new Vector3(),
    size: 0,
    at: LONG_AGO,
  }));
  const place = new Object3D();
  place.rotation.x = TILT;
  let next = 0;
  return {
    view: crowd.view,
    puff(from, speed, size, now) {
      const one = all[next++ % PUFFS];
      if (!one) return;
      one.from.copy(from);
      one.speed.copy(speed);
      one.size = size;
      one.at = now;
    },
    draw(now) {
      crowd.clear();
      const { seconds, small, rises, slows } = LIVES;
      for (const { from, speed, size, at } of all) {
        const part = (now - at) / seconds;
        if (part >= 1) continue;
        const far = (1 - Math.exp(-slows * part * seconds)) / slows;
        place.position.copy(from).addScaledVector(speed, far);
        place.position.y += rises * part ** 2;
        place.scale.setScalar(size * (small + (1 - small) * smooth(part * 2)));
        place.updateMatrix();
        seen.setX(crowd.view.count, 1 - smooth(part * 1.2 - 0.2));
        crowd.add(place.matrix);
      }
      seen.needsUpdate = crowd.view.visible;
    },
  };
}
