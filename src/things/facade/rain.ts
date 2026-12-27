import { type InstancedMesh, Object3D } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { BLUE } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import { SLOPE, TOP } from './frame.ts';
import { FAMILY, type Facade, FULL, HALF } from './logic.ts';

const DROPS = 100;
const FROM = 4.3;
const FALLS = 7;
/** The way of a drop from the cloud, down the roof and to the ground is never longer. */
const WAY = 9;
const EAVES = HALF + 0.3;
const UMBRELLA = { radius: 0.62, high: 1.6 };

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
  const x = (chance(i + 1) * 2 - 1) * (HALF - 0.1);
  const deep = 0.75 + chance(i + 301) * (FULL - 0.6);
  const over = FAMILY.findIndex((one) => Math.hypot(one.x - x, one.deep - deep) < UMBRELLA.radius);
  return { x, deep, late: chance(i + 601) * WAY, over };
});

/** Puts a drop on its way: down, along the roof if there is one, and down again. */
function fall(place: Object3D, drop: Drop, facade: Facade, now: number, raised: number): void {
  const { x, deep, late, over } = drop;
  const way = (now * FALLS + late) % WAY;
  const hasRoof = deep < facade.depth;
  const ends = !hasRoof && over >= facade.dry ? UMBRELLA.high : 0;
  const roof = TOP + 0.1 + raised - Math.abs(x) * Math.tan(SLOPE);
  const side = Math.sign(x) || 1;
  const slid = hasRoof ? way - (FROM + raised - roof) : 0;
  let y = FROM + raised - way;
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
  place.scale.setScalar(y > ends ? 1 : 0);
}

interface Rain {
  readonly view: InstancedMesh;
  /** `raised` is how high the roof is above its place. */
  draw(facade: Facade, now: number, raised: number): void;
}

/** It rains only on the family. All drops are one draw call. */
export function createRain(): Rain {
  const one = buildBlocks([{ size: [0.04, 0.4, 0.04], at: [0, 0, 0], colour: BLUE }]);
  const view = repeat(one, DROPS);
  // Nobody sees the shadow of a drop.
  view.castShadow = false;
  view.receiveShadow = false;
  const place = new Object3D();
  return {
    view,
    draw(facade, now, raised) {
      ALL.forEach((drop, i) => {
        fall(place, drop, facade, now, raised);
        place.updateMatrix();
        view.setMatrixAt(i, place.matrix);
      });
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
