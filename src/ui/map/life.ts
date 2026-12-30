/** How a drawing moves on the paper: aside and down in parts of its size, turned in radians, and mirrored. */
export interface Move {
  readonly right: number;
  readonly down: number;
  readonly turn: number;
  readonly isMirrored: boolean;
}

const STILL: Move = { right: 0, down: 0, turn: 0, isMirrored: false };
/** So many seconds after its tick a drawing has landed and begins to live. */
const LANDED = 1.1;

/** Now and then something happens for a moment: 0 most of the time, then up to 1 and back. */
const sometimes = (seconds: number, every: number, long: number): number => {
  const at = seconds % every;
  return at > long ? 0 : Math.sin((at / long) * Math.PI);
};

/** What is repaired lives in the world, so it lives on the map too: the car drives around, the bell rings. */
const LIVES: Readonly<Record<string, (seconds: number) => Partial<Move>>> = {
  car: (seconds) => {
    const angle = seconds * 2.6;
    return {
      right: Math.cos(angle) * 0.3,
      down: Math.sin(angle) * 0.2,
      turn: Math.sin(angle * 4) * 0.05,
      isMirrored: Math.sin(angle) < 0,
    };
  },
  salmon: (seconds) => ({
    right: Math.sin(seconds * 1.3) * 0.16,
    down: Math.sin(seconds * 2.6) * 0.08,
    turn: Math.cos(seconds * 2.6) * 0.14,
    isMirrored: Math.cos(seconds * 1.3) < 0,
  }),
  alarm: (seconds) => ({ turn: Math.sin(seconds * 9) * 0.3 * sometimes(seconds, 3.4, 1.8) }),
  hand: (seconds) => ({ turn: Math.sin(seconds * 8) * 0.24 * sometimes(seconds + 1, 3.8, 1.5) }),
  professor: (seconds) => ({
    down: -Math.abs(Math.sin(seconds * 7)) * 0.1 * sometimes(seconds + 2, 4.2, 1.3),
  }),
  pizza: (seconds) => ({ turn: Math.sin(seconds * 6) * 0.12 * sometimes(seconds, 4.6, 1.2) }),
};

/** `age` is the time since its tick. */
export const moveOf = (name: string, age: number): Move =>
  age < LANDED ? STILL : { ...STILL, ...LIVES[name]?.(age - LANDED) };
