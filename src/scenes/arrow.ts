import { smooth } from '../core/curves.ts';
import { createEditor, type Tool } from '../ui/editor.ts';
import { HOUSES_AT, reaches } from '../world/building/arrow.ts';
import { clock, partOf, SPANS } from '../world/building/clock.ts';
import { GROWS } from '../world/building/motion.ts';
import type { Point } from '../world/map.ts';
import * as texts from './texts.ts';

/** With this tool the arrow makes every layer. */
const TOOLS: Readonly<Record<keyof typeof texts.LAYERS, Tool>> = {
  outline: 'frame',
  ground: 'pull',
  roads: 'pen',
  lake: 'press',
  trees: 'brush',
  houses: 'stamp',
  things: 'stamp',
  sky: 'pull',
};
const LAYERS = Object.keys(TOOLS) as (keyof typeof TOOLS)[];

/** Everything is told in seconds after the yes. First the program slides in, and when the colour comes it goes again. */
const COMES = { from: 0.05, long: 0.5 };
/** The robot takes his first tool. */
const TAKES_AT = 0.7;
/** He presses the button that lets the colour begin. */
const RENDERS = { at: 8.48, long: 0.16 };
const GOES = { from: 9.03, long: 0.7 };

/** The program of the robot. It counts what he makes. */
export function createProgram(trees: readonly Point[], things: readonly Point[]) {
  const editor = createEditor(texts.PROGRAM);
  const planted = trees.map((tree) => reaches('trees', tree) + GROWS);
  const stamped = [
    ...HOUSES_AT.map((house) => reaches('houses', house)),
    ...things.map((thing) => reaches('things', thing)),
  ];
  const count = (times: readonly number[]) =>
    times.reduce((sum, at) => sum + Number(at <= clock.value), 0);

  function drawFrame(now: number): void {
    const part =
      smooth((now - COMES.from) / COMES.long) * (1 - smooth((now - GOES.from) / GOES.long));
    editor.show(part);
    if (part === 0) return;
    const layer = LAYERS.findLast((one) => now >= SPANS[one][0]);
    if (partOf('sky') === 1) editor.take('arrow');
    else editor.take(layer ? TOOLS[layer] : now > TAKES_AT ? TOOLS.outline : 'arrow');
    const done = LAYERS.filter((one) => partOf(one) === 1).length;
    const forest = count(planted);
    editor.tell(forest + count(stamped) + done, forest);
    if (now >= RENDERS.at) editor.say(texts.RENDERS);
    else editor.say(layer ? texts.adds(texts.LAYERS[layer]) : texts.NEW_SCENE);
    editor.press(now > RENDERS.at && now < RENDERS.at + RENDERS.long);
  }

  return {
    draw(): void {
      drawFrame(clock.value);
    },
  };
}
