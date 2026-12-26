import { Color } from 'three/webgpu';

const FIRS = [0x355a2f, 0x456c36, 0x2d502d, 0x50743a];
const GOLD = [0xe8a51c, 0xf2bd2e, 0xd98a1a, 0xc9a227, 0xe6c84a];
const RED = [0xcf6322, 0xdb7a26, 0xc15420, 0xe08c30, 0xd46c24];
const GREEN = [0x5d8a2c, 0x7ba236, 0x48752a, 0x93b044, 0x6b9431];

const pick = (colours: readonly number[], roll: () => number) =>
  new Color(colours[Math.floor(roll() * colours.length)] ?? 0);

export const firColour = (roll: () => number): Color => pick(FIRS, roll);

/** Autumn does not come to every tree at the same time, but neighbours look alike. */
export function leafColour(x: number, z: number, roll: () => number): Color {
  const drift =
    Math.sin(x * 0.21 + 1) + Math.sin(-z * 0.17 + x * 0.1) + (roll() + roll() - 1) * 1.7;
  if (drift > 0.5) return pick(RED, roll);
  return pick(drift > -1.2 ? GOLD : GREEN, roll);
}
