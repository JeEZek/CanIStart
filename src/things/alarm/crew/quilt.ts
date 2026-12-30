import type { Object3D } from 'three/webgpu';
import { arc } from '../../../core/curves.ts';
import type { Does } from './firemen.ts';

/** It flies up and falls back on the empty bed. On its way it only rocks, because it has no lower side. */
const FLIES = { seconds: 1.15, high: 1.75, aside: 0.25, rocks: 0.35, flat: 0.45 };
const COMES_BACK = 0.7;
/** Whoever sits up pushes it down to his feet. */
const SLIDES = { far: 0.5, down: 0.05, haste: 13, short: 0.25, tilt: 0.12 };
/** A sleeper breathes. */
const BREATH = { pace: 1.8, high: 0.05 };

/** The quilt of a fireman. `side` is where his pillow is. */
export function createQuilt(quilt: Object3D, side: number) {
  const home = quilt.position.clone();
  let flown = 0;
  let slid = 0;
  /** `passed` counts the seconds since the last picture. */
  return (does: Does, passed: number, now: number): void => {
    const isSitting = does === 'sits up' || does === 'takes off';
    slid += (Number(isSitting) - slid) * (1 - Math.exp(-SLIDES.haste * passed));
    if (does === 'lies down') flown = Math.max(0, flown - passed / COMES_BACK);
    else if (does !== 'sleeps' && !isSitting) flown = Math.min(1, flown + passed / FLIES.seconds);
    const breath = does === 'sleeps' ? Math.sin(now * BREATH.pace + side) * BREATH.high : 0;
    quilt.position.copy(home);
    quilt.position.x -= side * (FLIES.aside * flown + SLIDES.far * slid);
    quilt.position.y += FLIES.high * arc(flown) - SLIDES.down * slid;
    quilt.rotation.x = Math.sin(flown * Math.PI * 2) * FLIES.rocks;
    const rocks = Math.sin(flown * Math.PI * 3) * FLIES.rocks * 0.7;
    quilt.rotation.z = side * (rocks - SLIDES.tilt * slid);
    quilt.scale.set(1 - SLIDES.short * slid, 1 + breath - flown * FLIES.flat, 1);
  };
}
