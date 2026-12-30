import type { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { smooth } from '../core/curves.ts';
import { createCursor } from '../ui/cursor.ts';
import { createEditor, type Tool } from '../ui/editor.ts';
import { isCarried, LETS_GO } from '../world/building/arrival.ts';
import { arrowAt, HOUSES_AT, reaches } from '../world/building/arrow.ts';
import { clock, partOf, RUNS_AT, SPANS } from '../world/building/clock.ts';
import { GROWS } from '../world/building/motion.ts';
import type { Point } from '../world/map.ts';
import { createPixels, type Place } from './pixels.ts';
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
/** The arrow goes to its first tool, takes it and joins its way through the scene. */
const TAKES = { from: 0.12, arrives: 0.66, at: 0.7, leaves: 0.95, works: 1.5 };
/** Then it presses the button that lets the colour begin. */
const RENDERS = { from: SPANS.sky[1], arrives: 8.43, at: 8.48, long: 0.16 };
const GOES = { from: 9.03, long: 0.7, right: 260, down: 90 };
/** After it has let the visitor go it flies up and away for a second, faster and faster. */
const FLIES = { right: 420, up: 720 };
/** It holds him by his backpack, from the side, so that one still sees him. The box around him begins below his feet. */
const HOLDS = { right: 0.16, high: 0.74 };
const BOX = { low: -0.06, high: 1.12, wide: 0.92 };
/** The yes, its first tool, the button, and then it lets the visitor go. */
const CLICKS = [
  { at: 0, long: 0.4 },
  { at: TAKES.at, long: 0.4 },
  { at: RENDERS.at, long: 0.5 },
  { at: RUNS_AT + LETS_GO, long: 0.4 },
];

function between(from: Place, to: Place, part: number): Place {
  const eased = smooth(part);
  return { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased };
}

/** How far the ring around its last click is. After 1 one does not see it any more. */
function clickAt(now: number): number {
  const last = CLICKS.findLast(({ at }) => now >= at);
  return last ? (now - last.at) / last.long : 0;
}

/** The program of the robot: its frame, and the arrow with which he does everything. */
export function createProgram(
  camera: PerspectiveCamera,
  canvas: HTMLElement,
  trees: readonly Point[],
  things: readonly Point[],
) {
  const editor = createEditor(texts.PROGRAM);
  const cursor = createCursor(texts.ROBOT);
  const pixelsOf = createPixels(camera, canvas);
  const planted = trees.map((tree) => reaches('trees', tree) + GROWS);
  const stamped = [
    ...HOUSES_AT.map((house) => reaches('houses', house)),
    ...things.map((thing) => reaches('things', thing)),
  ];
  const count = (times: readonly number[]) =>
    times.reduce((sum, at) => sum + Number(at <= clock.value), 0);
  /** Where the visitor has pressed last. There the arrow comes out from under his mouse. */
  let pressed: Place | null = null;
  addEventListener(
    'pointerdown',
    ({ clientX, clientY }) => {
      pressed = { x: clientX, y: clientY };
    },
    { capture: true },
  );
  /** Where the arrow was before it went on to something else. */
  let left: Place = { x: 0, y: 0 };

  /** Whoever answers with a key sees the arrow come out of the word "Yes". */
  function findYes(): Place {
    const yes = document.querySelector('.panel .answer')?.getBoundingClientRect();
    return yes ? { x: yes.left + 44, y: yes.top + yes.height / 2 } : left;
  }

  function works(now: number): Place {
    const { x, y, z } = arrowAt(now);
    return pixelsOf(x, y, z);
  }

  /** Where the arrow is while the world is built. */
  function builds(now: number): Place {
    const tool = editor.toolAt(TOOLS.outline);
    if (now < TAKES.leaves)
      return between(pressed ?? left, tool, (now - TAKES.from) / (TAKES.arrives - TAKES.from));
    if (now < TAKES.works)
      return between(tool, works(now), (now - TAKES.leaves) / (TAKES.works - TAKES.leaves));
    if (now < RENDERS.from) {
      left = works(now);
      return left;
    }
    const at = between(
      left,
      editor.button,
      (now - RENDERS.from) / (RENDERS.arrives - RENDERS.from),
    );
    // The button goes away with the program, and the arrow leaves the picture at the side.
    const gone = smooth((now - GOES.from) / GOES.long);
    return { x: at.x + GOES.right * gone, y: at.y + GOES.down * gone };
  }

  function drawArrow(now: number, { x, y, z }: Vector3): void {
    const since = now - RUNS_AT;
    const holds = isCarried(since);
    let at: Place | null = null;
    if (now === 0) left = findYes();
    else if (now < GOES.from + GOES.long) at = builds(now);
    else if (holds) at = left = pixelsOf(x + HOLDS.right, y + HOLDS.high, z);
    else if (since > LETS_GO && since < LETS_GO + 1) {
      const gone = (since - LETS_GO) ** 2;
      at = { x: left.x + FLIES.right * gone, y: left.y - FLIES.up * gone };
    }
    const foot = pixelsOf(x, y + BOX.low, z);
    const high = foot.y - pixelsOf(x, y + BOX.high, z).y;
    cursor.hold(texts.YOU, holds ? { ...foot, wide: high * BOX.wide, high } : null);
    if (at) cursor.show(at.x, at.y, clickAt(now));
    else cursor.hide();
  }

  function drawFrame(now: number): void {
    const part =
      smooth((now - COMES.from) / COMES.long) * (1 - smooth((now - GOES.from) / GOES.long));
    editor.show(part);
    if (part === 0) return;
    const layer = LAYERS.findLast((one) => now >= SPANS[one][0]);
    if (partOf('sky') === 1) editor.take('arrow');
    else editor.take(layer ? TOOLS[layer] : now > TAKES.at ? TOOLS.outline : 'arrow');
    const done = LAYERS.filter((one) => partOf(one) === 1).length;
    const forest = count(planted);
    editor.tell(forest + count(stamped) + done, forest);
    if (now >= RENDERS.at) editor.say(texts.RENDERS);
    else editor.say(layer ? texts.adds(texts.LAYERS[layer]) : texts.NEW_SCENE);
    editor.press(now > RENDERS.at && now < RENDERS.at + RENDERS.long);
  }

  return {
    /** After the camera has found its place. `visitor` is where one sees him. */
    draw(visitor: Vector3): void {
      drawFrame(clock.value);
      drawArrow(clock.value, visitor);
    },
  };
}
