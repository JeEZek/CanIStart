import { Color } from 'three/webgpu';

const FIRS = [0x355a2f, 0x456c36, 0x2d502d, 0x50743a];
const GOLD = [0xe8a51c, 0xf2bd2e, 0xd98a1a, 0xc9a227, 0xe6c84a];

const pick = (colours: readonly number[], roll: () => number) =>
  new Color(colours[Math.floor(roll() * colours.length)] ?? 0);

export const firColour = (roll: () => number): Color => pick(FIRS, roll);
export const leafColour = (roll: () => number): Color => pick(GOLD, roll);
