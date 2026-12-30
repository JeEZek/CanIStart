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
/** Some drawings make a little room for their neighbours. */
const ASIDE: Readonly<Record<string, Spot>> = {
  hand: [0, 3],
  pizza: [0, 4],
  salmon: [0, 8],
  professor: [5, 0],
  stairs: [0, -5],
  facade: [0, -3],
};

function shape(tag: string, attributes: Record<string, string | number>): SVGElement {
  const one = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) one.setAttribute(name, `${value}`);
  return one;
}

const put = ([x, y]: Spot) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${SCALE})`;

const move = ([x, y]: Spot, [right, down]: Spot = [0, 0]): Spot => [x + right, y + down];

/** Everything that is on the paper: the village below, above it the stickers, and he himself on top. */
export function createDrawing(plan: Plan, you: string) {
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

  const over = shape('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, class: 'map' });
  const nose = shape('path', { d: NOSE });
  const word = shape('text', { y: WORD.above });
  word.textContent = you;
  const mark = shape('g', { class: 'you' });
  mark.append(shape('circle', { r: 3 }), nose, word);
  over.append(mark);
  return {
    view,
    get isReady() {
      return stickers.length > 0;
    },
    /** Draws everything anew, so many times larger than the plan. So it is sharp in every window. */
    async settle(scale: number): Promise<void> {
      const village = await toCanvas(paper() + drawVillage(plan, at), [WIDTH, HEIGHT], scale);
      if (stickers.length === 0)
        stickers = await Promise.all(tasks.map(({ name }) => cutSticker(name)));
      Object.assign(pen.canvas, { width: village.width, height: village.height });
      view.replaceChildren(village, pen.canvas, over);
    },
    /** What is done has a tick. */
    paint(done: readonly boolean[]): void {
      const scale = pen.canvas.width / WIDTH;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, WIDTH, HEIGHT + 1);
      pen.imageSmoothingQuality = 'high';
      for (const task of order) {
        const sticker = stickers[task.number];
        if (sticker) drawTask(pen, sticker, task, done[task.number] ?? false);
      }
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
