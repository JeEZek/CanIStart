import { BoxGeometry, type Mesh } from 'three/webgpu';
import { layRow } from '../../shared/sticks.ts';
import { buildWood, carve, SAWN } from '../../shared/wood.ts';

const WOOD = 0xd9a05e;
const LEGS = 0x8a5a36;
/** It is made for somebody who is one meter tall. */
const SEAT = { width: 1.5, deep: 0.42, high: 0.31, sticks: 3, thick: 0.045 };
const BACK = { height: 0.27, middle: 0.58, behind: 0.23, leans: -0.18, sticks: 2 };
const LEG = { aside: 0.56, thick: 0.07, deep: 0.36, sunk: 0.1 };

/** A bench of sticks, like the signs. It looks along Z. */
export function buildBench(): Mesh {
  const { width, deep, high, thick } = SEAT;
  const row = { width, thick, z: 0, colour: WOOD };
  const seat = layRow({ ...row, height: deep, count: SEAT.sticks }).map((stick) =>
    stick.rotateX(-Math.PI / 2).translate(0, high, 0),
  );
  const back = layRow({ ...row, height: BACK.height, count: BACK.sticks }).map((stick) =>
    stick.rotateX(BACK.leans).translate(0, BACK.middle, -BACK.behind),
  );
  const legs = [-1, 1].flatMap((side) => {
    const foot = new BoxGeometry(LEG.thick, high + LEG.sunk, LEG.deep);
    const post = new BoxGeometry(LEG.thick, BACK.middle, LEG.thick);
    return [
      carve(foot, LEGS, SAWN).translate(side * LEG.aside, (high - LEG.sunk) / 2, 0),
      carve(post, LEGS, SAWN)
        .rotateX(BACK.leans)
        .translate(side * LEG.aside, BACK.middle / 2 + 0.12, -BACK.behind - 0.01),
    ];
  });
  return buildWood([...seat, ...back, ...legs]);
}
