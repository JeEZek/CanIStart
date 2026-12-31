/** The same noise never comes twice within so many seconds, also if one of them is planned for later. */
const RESTS = 0.1;

/** Says which of `count` takes comes next, or null if it has just been heard. `now` in seconds. */
export type Choice = (name: string, count: number, now: number) => number | null;

/** By chance, but never the same one twice in a row. `roll` gives numbers from 0 to 1. */
export function createChoice(roll: () => number): Choice {
  const last = new Map<string, { readonly take: number; readonly at: number }>();
  return (name, count, now) => {
    const before = last.get(name);
    if (before && Math.abs(now - before.at) < RESTS) return null;
    const others = before && count > 1 ? count - 1 : count;
    const found = Math.floor(roll() * others);
    const take = before && others < count && found >= before.take ? found + 1 : found;
    last.set(name, { take, at: now });
    return take;
  };
}
