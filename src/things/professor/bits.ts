import {
  Color,
  DoubleSide,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { paperDice as dice } from './dice.ts';
import { coveredAt, markAt, placeOf } from './lying.ts';
import { FACE } from './outline.ts';
import { topAt } from './wayDown.ts';

/** Bits of paper: so fast they fly up and to all sides, the air brakes them, and then they sink like leaves. */
const BITS = { count: 64, up: 5.2, aside: 3.4, air: 2.6, sinks: 0.95, from: 0.75 };
const SIZE = { least: 0.0525, more: 0.1125 };
/** After so many seconds nobody sees them any more. */
const STAYS = 5.5;
const COLOURS = [0xffffff, 0xfff3dc, 0xf3c49a, 0xe9e2d6, 0xb23a2c, 0xffffff];

/** What flies out of the paper face when a head bursts through. */
export function createBits() {
  const material = new MeshStandardMaterial({ roughness: 0.95, side: DoubleSide });
  const view = new InstancedMesh(new PlaneGeometry(1, 1), material, BITS.count);
  view.frustumCulled = false;
  view.castShadow = true;
  view.visible = false;
  const middle = placeOf(FACE);
  const flights = Array.from({ length: BITS.count }, (_, i) => {
    view.setColorAt(i, new Color(COLOURS[i % COLOURS.length]));
    const angle = dice(i) * Math.PI * 2;
    const speed = BITS.aside * (0.25 + dice(i * 3 + 1));
    const [asideX, asideZ] = [Math.cos(angle) * speed, Math.sin(angle) * speed];
    // There it comes to rest.
    const x = middle.x + (Math.cos(angle) * FACE.radius) / 2 + asideX / BITS.air;
    const z = middle.z + (Math.sin(angle) * FACE.radius) / 2 + asideZ / BITS.air;
    return {
      x,
      z,
      asideX,
      asideZ,
      up: BITS.up * (0.55 + 0.75 * dice(i * 5 + 2)),
      floor: coveredAt({ x, z }) > 0 ? topAt(markAt({ x, z }).up) + 0.02 : 0.03,
      size: SIZE.least + SIZE.more * dice(i * 7 + 3) ** 2,
      spins: 5 + 9 * dice(i * 11 + 4),
      turn: dice(i * 13 + 5) * 6,
    };
  });
  const matrix = new Matrix4();
  const place = new Vector3();
  const size = new Vector3();
  const spin = new Quaternion();
  const euler = new Euler();
  return {
    view,
    /** `since`: for how many seconds they have been flying. */
    draw(since: number) {
      view.visible = since > 0 && since < STAYS;
      if (!view.visible) return;
      const gone = Math.exp(-BITS.air * since);
      const pushed = (1 - gone) / BITS.air;
      const left = Math.min(1, (STAYS - since) * 2);
      flights.forEach(({ x, z, asideX, asideZ, up, floor, size: large, spins, turn }, i) => {
        const high = BITS.from + up * pushed - BITS.sinks * (since - pushed);
        const isDown = high < floor;
        const swings = isDown ? 0 : 0.1 * Math.sin(since * 4 + turn);
        place.set(
          x - (asideX * gone) / BITS.air + swings,
          Math.max(floor, high),
          z - (asideZ * gone) / BITS.air,
        );
        if (isDown) euler.set(-Math.PI / 2, 0, turn);
        else euler.set(since * spins, turn + since * 2, since * spins * 0.4);
        size.set(large * 1.5 * left, large * left, 1);
        view.setMatrixAt(i, matrix.compose(place, spin.setFromEuler(euler), size));
      });
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
