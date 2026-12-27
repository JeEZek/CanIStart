import { type InstancedMesh, Object3D } from 'three/webgpu';
import { repeat } from '../../shared/many.ts';
import type { Model } from '../../shared/model.ts';
import { CLOUD, SLOPE, TOP } from './frame.ts';
import { FAMILY, type Facade, FULL, HALF, HOUSE } from './logic.ts';
import { allOf } from './parts.ts';

const DROPS = 110;
const FROM = 3.7;
const FALLS = 5.5;
/** The way of a drop from the cloud, down the roof and to the ground is never longer. */
const WAY = 9;
/** It stops so many seconds after the house has become whole. */
const STOPS = 1.2;
const EAVES = HALF + 0.25;
/** So high the drops hit the pot of the child and the two umbrellas. */
const SHIELDS = [
  { radius: 0.25, high: 1.35 },
  { radius: 0.62, high: 1.45 },
  { radius: 0.62, high: 1.45 },
];
/** They fall so far around the middle of the cloud. */
const AROUND = { wide: 1.75, narrow: 1.05 };
/** The rain fills the plates again and again. */
const PLATES = { count: 3, seconds: 7, deep: 0.03, narrow: 0.8, wider: 0.35 };

interface Drop {
  readonly x: number;
  readonly deep: number;
  readonly late: number;
  /** The number of the one whose umbrella it hits, or -1. */
  readonly over: number;
}

/** A number from 0 to 1 that looks random and is the same in every visit. */
const chance = (i: number) => Math.abs((Math.sin(i * 91.7) * 4375.5) % 1);

const ALL = Array.from({ length: DROPS }, (_, i): Drop => {
  const angle = chance(i + 1) * Math.PI * 2;
  const far = Math.sqrt(chance(i + 301));
  const right = Math.cos(angle) * far * AROUND.wide;
  const near = Math.sin(angle) * far * AROUND.narrow;
  const cos = Math.cos(HOUSE.turn);
  const sin = Math.sin(HOUSE.turn);
  const x = Math.min(HALF, Math.max(-HALF, CLOUD.x + right * cos - near * sin));
  const deep = Math.min(FULL, CLOUD.deep - right * sin - near * cos);
  const over = FAMILY.findIndex(
    (one, who) => Math.hypot(one.x - x, one.deep - deep) < (SHIELDS[who]?.radius ?? 0),
  );
  return { x, deep, late: chance(i + 601) * WAY, over };
});

/** Puts a drop on its way: down, along the roof if there is one, and down again. `since` the repair it only rains a little longer. */
function fall(
  place: Object3D,
  drop: Drop,
  facade: Facade,
  now: number,
  since: number,
  raised: number,
): void {
  const { x, deep, late, over } = drop;
  const way = (now * FALLS + late) % WAY;
  const isLate = since - way / FALLS > STOPS;
  const hasRoof = deep < facade.depth;
  const ends = !hasRoof && over >= facade.dry ? (SHIELDS[over]?.high ?? 0) : 0;
  const roof = TOP + 0.1 + raised - Math.abs(x) * Math.tan(SLOPE);
  const side = Math.sign(x) || 1;
  const from = FROM + (hasRoof ? raised + 0.6 : 0);
  const slid = hasRoof ? way - (from - roof) : 0;
  let y = from - way;
  let aside = Math.abs(x);
  let turn = 0;
  if (slid > 0) {
    const long = (EAVES - aside) / Math.cos(SLOPE);
    const onRoof = Math.min(slid, long);
    aside += onRoof * Math.cos(SLOPE);
    y = roof - onRoof * Math.sin(SLOPE) - (slid - onRoof);
    if (slid < long) turn = side * (Math.PI / 2 - SLOPE);
  }
  place.position.set(side * aside, y, -deep);
  place.rotation.z = turn;
  place.scale.setScalar(y > ends && !isLate ? 1 : 0);
}

interface Rain {
  readonly view: InstancedMesh;
  /** `since` seconds ago the house has become whole, and `raised` is how high the roof is above its place. */
  draw(facade: Facade, now: number, since: number, raised: number): void;
}

/** It rains only on the family and into its soup. All drops are one draw call. */
export function createRain(model: Model): Rain {
  const view = repeat(model.mesh('drop'), DROPS);
  // Nobody sees the shadow of a drop.
  view.castShadow = false;
  view.receiveShadow = false;
  const place = new Object3D();
  const plates = allOf(model, 'water', PLATES.count).map((water) => ({
    water,
    low: water.position.y,
  }));
  return {
    view,
    draw(facade, now, since, raised) {
      ALL.forEach((one, i) => {
        fall(place, one, facade, now, since, raised);
        place.updateMatrix();
        view.setMatrixAt(i, place.matrix);
      });
      view.instanceMatrix.needsUpdate = true;
      plates.forEach(({ water, low }, i) => {
        const full = (now / PLATES.seconds + i / PLATES.count) % 1;
        water.position.y = low + full * PLATES.deep;
        water.scale.x = water.scale.z = PLATES.narrow + full * PLATES.wider;
      });
    },
  };
}
