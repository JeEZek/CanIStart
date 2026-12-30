import { INK } from './crayons.ts';
import { setHand, writeName } from './names.ts';
import { blank, paper, toCanvas } from './paper.ts';
import { frameOf, HEIGHT, type Plan, type Point, type Spot, WIDTH } from './plan.ts';
import { cutSticker, type Sticker } from './stickers.ts';
import { drawTask } from './task.ts';
import { drawVillage } from './village.ts';

interface Visitor extends Point {
  readonly turn: number;
}

const SVG = 'http://www.w3.org/2000/svg';
/** So much larger than it is stands his mark on the paper. */
const SCALE = 2.5;
/** The word beside him stands above him, or below him where the paper ends. */
const WORD = { above: -5.4, below: 11, high: 32 };
const NOSE = 'M-2 2.4L0 6.2L2 2.4Z';
/** The names stand above their drawings, because he mostly stands below them. */
const NAME_ABOVE = 27;
/** Some drawings, and some names, make a little room for their neighbours. */
const ASIDE: Readonly<Record<string, Spot>> = {
  hand: [0, 3],
  pizza: [0, 4],
  salmon: [0, 8],
  professor: [5, 0],
  stairs: [0, -5],
  facade: [0, -3],
};
/** The hand has its name beside it: above it there is the road on which he begins. */
const NAME_ASIDE: Readonly<Record<string, Spot>> = { hand: [-48, 35], pizza: [3, 1] };

function shape(tag: string, attributes: Record<string, string | number>): SVGElement {
  const one = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) one.setAttribute(name, `${value}`);
  return one;
}

const put = ([x, y]: Spot) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${SCALE})`;

const move = ([x, y]: Spot, [right, down]: Spot = [0, 0]): Spot => [x + right, y + down];

/** Everything that is on the paper: the village below, above it the stickers, and he himself on top. */
export function createDrawing(plan: Plan, signature: string, you: string) {
  const at = frameOf(plan.half);
  const tasks = plan.tasks.map((task, i) => ({
    ...task,
    number: i,
    spot: move(at(task), ASIDE[task.name]),
    turn: (((i * 5) % 7) - 3) * 0.025,
  }));
  // What is nearer to the camera covers what is behind it.
  const order = [...tasks].sort((one, other) => one.spot[1] - other.spot[1]);
  const view = document.createElement('div');
  view.className = 'paper';
  const pen = blank();
  let stickers: readonly Sticker[] = [];
  let names: HTMLCanvasElement | null = null;

  const over = shape('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, class: 'map' });
  const nose = shape('path', { d: NOSE });
  const word = shape('text', { y: WORD.above });
  word.textContent = you;
  const mark = shape('g', { class: 'you' });
  mark.append(shape('circle', { r: 3 }), nose, word);
  over.append(mark);

  /** The names never change, so they are written once. */
  function writeNames(scale: number): HTMLCanvasElement {
    const ink = blank(pen.canvas.width, pen.canvas.height);
    ink.scale(scale, scale);
    for (const { name, text, spot } of tasks)
      writeName(ink, text, move(move(spot, [0, -NAME_ABOVE]), NAME_ASIDE[name]));
    ink.fillStyle = INK;
    ink.textAlign = 'right';
    setHand(ink, 13);
    ink.fillText(signature, WIDTH - 13, HEIGHT - 4);
    return ink.canvas;
  }

  return {
    view,
    get isReady() {
      return names !== null;
    },
    /** Draws everything anew, so many times larger than the plan. So it is sharp in every window. */
    async settle(scale: number): Promise<void> {
      const village = await toCanvas(paper() + drawVillage(plan, at), [WIDTH, HEIGHT], scale);
      if (stickers.length === 0)
        stickers = await Promise.all(tasks.map(({ name }) => cutSticker(name)));
      Object.assign(pen.canvas, { width: village.width, height: village.height });
      names = writeNames(scale);
      view.replaceChildren(village, pen.canvas, over);
    },
    /** `ages` says how many seconds ago every task got its tick. */
    paint(ages: readonly number[], isCalm: boolean): void {
      const scale = pen.canvas.width / WIDTH;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, WIDTH, HEIGHT + 1);
      pen.imageSmoothingQuality = 'high';
      for (const task of order) {
        const sticker = stickers[task.number];
        if (sticker) drawTask(pen, sticker, task, ages[task.number] ?? -1, isCalm);
      }
      if (names) pen.drawImage(names, 0, 0, WIDTH, HEIGHT);
    },
    /** Moves the mark that says where he is and where he looks. */
    locate(visitor: Visitor): void {
      const spot = at(visitor);
      mark.setAttribute('transform', put(spot));
      word.setAttribute('y', `${spot[1] < WORD.high ? WORD.below : WORD.above}`);
      nose.setAttribute('transform', `rotate(${((-visitor.turn * 180) / Math.PI).toFixed(0)})`);
    },
  };
}
