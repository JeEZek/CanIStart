/** Chance that is the same every time: for the same seed always the same number between 0 and 1. */
const createDice =
  (pace: number, start: number) =>
  (seed: number): number => {
    const wild = Math.sin(seed * pace + start) * 43758.5453;
    return wild - Math.floor(wild);
  };

export const paperDice = createDice(91.7, 47.3);
/** With these numbers no thick puff lies before the face in the hole. */
export const dustDice = createDice(127.1, 311.7);
