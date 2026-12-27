import { Color } from 'three/webgpu';

const FIRS = [0x355a2f, 0x456c36, 0x2d502d, 0x50743a];

const pick = (colours: readonly number[], roll: () => number) =>
  new Color(colours[Math.floor(roll() * colours.length)] ?? 0);

export const firColour = (roll: () => number): Color => pick(FIRS, roll);
