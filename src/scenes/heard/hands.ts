import { type Noise, QUIET } from '../../shared/noise.ts';
import type { Moment } from './moment.ts';

/** So much farther it has to be stretched until it creaks again, and so many steps are at least between two creaks. */
const CREAKS = { every: 0.42, rests: 48 };
/** One hears it as soon as it is stretched so far. */
const FIRST = 0.12;
/** The farther it is stretched, the louder and the higher it creaks. */
const LOUD = { least: 0.4, more: 0.55 };
const PITCH = { least: 0.94, more: 0.14 };

/** How far he stretches something, from 0 to 1. At the rope of the professor he leans back instead. */
function stretchOf({ grasp, act }: Moment): number {
  if (grasp.isHolding) return grasp.stretch;
  return act?.deed === 'tugs' ? act.part : 0;
}

/** What he takes in his hands: he takes it, it creaks like leather, and it comes off or slips back. */
export function createHands() {
  /** So far it has been stretched since the last creak. */
  let given = 0;
  let rested = CREAKS.rests;
  let isFirst = true;

  function creak(stretch: number, before: number): readonly Noise[] {
    rested++;
    if (stretch === 0) [given, isFirst] = [0, true];
    given += Math.max(0, stretch - before);
    const gives = given > CREAKS.every || (isFirst && stretch > FIRST);
    if (!gives || rested <= CREAKS.rests) return QUIET;
    [given, rested, isFirst] = [0, 0, false];
    const loud = LOUD.least + LOUD.more * stretch;
    return [{ name: 'stretch', loud, pitch: PITCH.least + PITCH.more * stretch }];
  }

  return (now: Moment, before: Moment): readonly Noise[] => {
    const [stretch, was] = [stretchOf(now), stretchOf(before)];
    const creaks = creak(stretch, was);
    if (now.grasp.isHolding && !before.grasp.isHolding) return [{ name: 'take' }, ...creaks];
    if (now.grasp.fallen > 0 && before.grasp.fallen === 0) return [{ name: 'comes-off' }];
    const letsGo = before.grasp.isHolding && !now.grasp.isHolding && !now.act && was > FIRST;
    return letsGo ? [{ name: 'let-go', loud: 0.4 + 0.6 * was }] : creaks;
  };
}
