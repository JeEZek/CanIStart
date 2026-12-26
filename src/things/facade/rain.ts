import { type InstancedMesh, Object3D } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { BLUE } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import { type Facade, FULL, HALF } from './logic.ts';
import { SLOPE, TOP } from './parts.ts';

const DROPS = 100;
const FROM = 4.3;
const FALLS = 7;
/** The way of a drop from the sky, down the roof and to the ground is never longer. */
const WAY = 9;
const EAVES = HALF + 0.3;

interface Drop {
  readonly x: number;
  readonly deep: number;
  readonly late: number;
}

/** A number from 0 to 1 that looks random and is the same in every visit. */
const chance = (i: number) => Math.abs((Math.sin(i * 91.7) * 4375.5) % 1);

const ALL = Array.from({ length: DROPS }, (_, i): Drop => {
  const x = (chance(i + 1) * 2 - 1) * (HALF - 0.1);
  const deep = 0.75 + chance(i + 301) * (FULL - 0.6);
  return { x, deep, late: chance(i + 601) * WAY };
});

/** Puts a drop on its way: down, along the roof if there is one, and down again. */
function fall(place: Object3D, drop: Drop, facade: Facade, now: number): void {
  const { x, deep, late } = drop;
  const way = (now * FALLS + late) % WAY;
  const hasRoof = deep < facade.depth;
  const roof = TOP + 0.1 - Math.abs(x) * Math.tan(SLOPE);
  const side = Math.sign(x) || 1;
  const slid = hasRoof ? way - (FROM - roof) : 0;
  let y = FROM - way;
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
  place.scale.setScalar(y > 0 ? 1 : 0);
}

interface Rain {
  readonly view: InstancedMesh;
  draw(facade: Facade, now: number): void;
}

/** It rains only behind the front. All drops are one draw call. */
export function createRain(): Rain {
  const one = buildBlocks([{ size: [0.04, 0.4, 0.04], at: [0, 0, 0], colour: BLUE }]);
  const view = repeat(one, DROPS);
  // Nobody sees the shadow of a drop.
  view.castShadow = false;
  view.receiveShadow = false;
  const place = new Object3D();
  return {
    view,
    draw(facade, now) {
      ALL.forEach((drop, i) => {
        fall(place, drop, facade, now);
        place.updateMatrix();
        view.setMatrixAt(i, place.matrix);
      });
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
