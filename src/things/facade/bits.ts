import { Color, type InstancedMesh, Object3D, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, GREY, ORANGE, WHITE } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import { CHIMNEY } from './frame.ts';
import { type Facade, HALF, isRepaired } from './logic.ts';

const CLOUD: readonly (readonly [x: number, y: number, z: number, size: number])[] = [
  [0, 4.6, -2.6, 1.6],
  [-1.1, 4.45, -2.4, 1.1],
  [1.1, 4.5, -2.8, 1.2],
  [0.2, 4.5, -3.7, 1.1],
  [-0.2, 4.5, -1.5, 1.1],
];
const PUFFS = 4;
const STICK = CLOUD.length + PUFFS;
const STRAP = STICK + 1;
const COUNT = STRAP + 1;
const SMOKE = { waits: 0.5, seconds: 2.4, high: 1.5 };
const STICK_FALLS = 0.45;
const STICK_FOOT = new Vector3(2.7, 0.08, -2);
const LEANS = new Vector3(1.85, 1.9, -0.6);
const LIES = new Vector3(2.45, 0.08, 0.2);
/** The height of the hands. */
const HANDS = 0.55;

interface Bits {
  readonly view: InstancedMesh;
  draw(facade: Facade, depth: number, now: number, raised: number): void;
}

/** Cloud, smoke, the stick and the strap in his hands. All are boxes, so they are one draw call. */
export function createBits(): Bits {
  const box = buildBlocks([{ size: [1, 1, 1], at: [0, -0.5, 0], colour: WHITE }]);
  const view = repeat(box, COUNT);
  const colours = [
    ...CLOUD.map(() => DARK_GREY),
    ...Array.from({ length: PUFFS }, () => WHITE),
    GREY,
    ORANGE,
  ];
  colours.forEach((colour, i) => {
    view.setColorAt(i, new Color(colour));
  });
  const place = new Object3D();
  const from = new Vector3();
  const to = new Vector3();
  let fallenAt: number | null = null;

  function put(i: number) {
    place.updateMatrix();
    view.setMatrixAt(i, place.matrix);
  }

  /** A beam between the points `from` and `to`. */
  function span(i: number, thick: number) {
    place.position.lerpVectors(from, to, 0.5);
    place.lookAt(to);
    place.scale.set(thick, thick, from.distanceTo(to));
    put(i);
  }

  function drawCloud(now: number, raised: number) {
    CLOUD.forEach(([x, y, z, size], i) => {
      place.position.set(x + Math.sin(now * 0.7) * 0.1, y + raised, z);
      place.rotation.set(0, i, 0);
      place.scale.set(size, size * 0.6, size);
      put(i);
    });
  }

  function drawSmoke(facade: Facade, now: number, raised: number) {
    const isSmoking = facade.age * STEP_SECONDS > SMOKE.waits;
    for (let i = 0; i < PUFFS; i++) {
      const part = (now / SMOKE.seconds + i / PUFFS) % 1;
      const y = CHIMNEY.y + 0.2 + part * SMOKE.high + raised;
      place.position.set(CHIMNEY.x + part * 0.9, y, CHIMNEY.z);
      place.rotation.set(part * 2, i, 0);
      place.scale.setScalar(isSmoking ? Math.sin(part * Math.PI) * (0.35 + part * 0.35) : 0);
      put(CLOUD.length + i);
    }
  }

  return {
    view,
    draw(facade, depth, now, raised) {
      drawCloud(now, raised);
      drawSmoke(facade, now, raised);

      if (facade.isTouched) fallenAt ??= now;
      const fallen = fallenAt === null ? 0 : Math.min(1, (now - fallenAt) / STICK_FALLS);
      from.copy(STICK_FOOT);
      to.lerpVectors(LEANS, LIES, fallen * fallen);
      span(STICK, 0.14);

      const { hold } = facade;
      if (hold && !isRepaired(facade)) {
        from.set(Math.min(HALF, Math.max(-HALF, hold.x)), HANDS + 0.25, -depth);
        to.set(hold.x, HANDS, -hold.deep);
        span(STRAP, 0.12);
      } else {
        place.scale.setScalar(0);
        put(STRAP);
      }
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
