import { Color, type InstancedMesh, Matrix4, Object3D, Quaternion, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { BLUE, INK } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import type { Boxes } from './boxes.ts';
import { buildFireman } from './parts.ts';
import { BED_HEIGHT, BEDS } from './places.ts';

/** Here they land and spray the water. */
export const HOSES = [
  { x: 1.2, z: -1.3 },
  { x: 2.5, z: -1.4 },
] as const;
const FLIGHT_SECONDS = 0.8;
/** The second fireman is a little slower. */
const LATER = 0.12;
export const HOSES_START = FLIGHT_SECONDS + LATER;
const SPRAY_SECONDS = 1.7;
const CHEER_SECONDS = 4;
const UPRIGHT = new Vector3(0, 1, 0);
const QUILT_SECONDS = 1.5;
/** The bars of a Z: how high, how it is turned and how long. */
const BARS = [
  { y: 0.2, turn: 0, long: 0.4 },
  { y: 0, turn: 0.79, long: 0.5 },
  { y: -0.2, turn: 0, long: 0.4 },
];

const blue = new Color(BLUE);
const ink = new Color(INK);

/** On his back, the head on the pillow. */
const lying = BEDS.map(({ side }) =>
  new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(new Vector3(0, 0, side), new Vector3(side, 0, 0), new Vector3(0, 1, 0)),
  ),
);
const standing = new Quaternion();

interface Crew {
  readonly view: InstancedMesh;
  /** `shake` is how much the bell disturbs them in their sleep. */
  draw(boxes: Boxes, now: number, since: number, shake: number): void;
}

function drawSleep({ box, put }: Boxes, now: number) {
  for (const { x, z, side } of BEDS) {
    for (let i = 0; i < 2; i++) {
      const part = (now * 0.4 + i / 2) % 1;
      const size = (0.6 + part * 0.7) * Math.min(1, (1 - part) * 5);
      for (const { y, turn, long } of BARS) {
        const sway = Math.sin(part * 5) * 0.15;
        box.position.set(x + side * 0.7 + sway, 1.4 + part * 1.3 + y * size, z);
        box.rotation.set(0, 0, turn);
        box.scale.set(long * size, 0.09 * size, 0.06);
        put(ink);
      }
    }
  }
}

/** The quilts fly up. One of them comes down on the sock. */
function drawQuilts({ box, put }: Boxes, now: number, since: number, shake: number) {
  const part = Math.min(1, since / QUILT_SECONDS);
  for (const { x, z, side } of BEDS) {
    const breath = Math.sin(now * 1.8 + side) * 0.03 * (1 - part) + shake * 0.25;
    const lands = side > 0 ? 0.62 : 0;
    box.position.set(
      x - side * 0.4 + part * lands * 0.75,
      BED_HEIGHT + 0.2 + breath / 2 + part * lands + 2.6 * arc(part),
      z,
    );
    box.rotation.set(part * Math.PI * 2, 0, 0);
    box.scale.set(1.3 - part * lands * 0.75, 0.42 + breath - part * 0.2, 1.16);
    put(blue);
  }
}

/** Two firemen who sleep until the bell rings. */
export function createCrew(): Crew {
  const view = repeat(buildFireman(), BEDS.length);
  const man = new Object3D();

  function place(i: number, since: number, shake: number) {
    const bed = BEDS[i];
    const hose = HOSES[i];
    const lies = lying[i];
    if (!bed || !hose || !lies) return;
    const time = since - i * LATER;
    const part = smooth(time / FLIGHT_SECONDS);
    const x = bed.x - bed.side * 0.4;
    man.position.set(x + (hose.x - x) * part, 0, bed.z + (hose.z - bed.z) * part);
    man.position.y = (BED_HEIGHT + 0.16 + shake * 0.3) * (1 - part) + 3 * arc(part);
    const back = smooth((time - FLIGHT_SECONDS - SPRAY_SECONDS) / 0.3);
    standing.setFromAxisAngle(UPRIGHT, Math.PI * (1 - back));
    man.quaternion.slerpQuaternions(lies, standing, part);
    const cheer = time - FLIGHT_SECONDS - SPRAY_SECONDS;
    if (cheer > 0 && cheer < CHEER_SECONDS) man.position.y = 0.5 * arc((cheer * 2) % 1);
    man.updateMatrix();
    view.setMatrixAt(i, man.matrix);
  }

  return {
    view,
    draw(boxes, now, since, shake) {
      BEDS.forEach((_, i) => {
        place(i, since, shake);
      });
      view.instanceMatrix.needsUpdate = true;
      if (since === 0) drawSleep(boxes, now);
      drawQuilts(boxes, now, since, shake);
    },
  };
}
