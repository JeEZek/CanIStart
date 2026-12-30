import { paper, toCanvas } from './paper.ts';
import { frameOf, HEIGHT, type Plan, type Point, type Spot, WIDTH } from './plan.ts';
import { drawVillage, findTrees } from './village.ts';

interface Visitor extends Point {
  readonly turn: number;
}

interface Drawing {
  readonly view: HTMLElement;
  readonly isReady: boolean;
  /** Draws the village anew, so many times larger than the plan. So it is sharp in every window. */
  settle(scale: number): Promise<void>;
  tick(done: readonly boolean[]): void;
  /** Moves the mark that says where he is and where he looks. */
  locate(visitor: Visitor): void;
}

const SVG = 'http://www.w3.org/2000/svg';
/** So much larger than it is stands everything on the paper that is no line. */
const SCALE = 2.5;
const BOX = 7.4;
/** The word beside him stands above him, or below him where the paper ends. */
const WORD = { above: -5.4, below: 11, high: 32 };
const TREE = 'M-1.7 1.6L0-1.8L1.7 1.6M0 1.6V3';
const HILL = 'M-9 5Q-4-5 1-3Q6-6 10 5M0-4V-10H3V-4M-.8-10H3.8';
const TICK = 'M-2.6.2L-.6 2.6L3.4-3.4';
const NOSE = 'M-2 2.4L0 6.2L2 2.4Z';

function shape(tag: string, attributes: Record<string, string | number>): SVGElement {
  const one = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) one.setAttribute(name, `${value}`);
  return one;
}

const put = ([x, y]: Spot) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${SCALE})`;

function group(spot: Spot, className: string, ...parts: SVGElement[]): SVGElement {
  const one = shape('g', { transform: put(spot), class: className });
  one.append(...parts);
  return one;
}

/** Everything that is on the paper: the village below, and above it what changes, drawn with the pen of the note. */
export function createDrawing(plan: Plan, you: string): Drawing {
  const { half, lighthouse, tasks } = plan;
  const at = frameOf(half);
  const pen = document.createElementNS(SVG, 'svg');
  pen.setAttribute('viewBox', `0 0 ${WIDTH} ${HEIGHT}`);
  pen.classList.add('map');
  const view = document.createElement('div');
  view.className = 'paper';
  let isReady = false;

  // Turned a little, like boxes that somebody has drawn by hand.
  const boxes = tasks.map((task, i) => {
    const box = shape('rect', { x: -BOX / 2, y: -BOX / 2, width: BOX, height: BOX, rx: 1 });
    box.setAttribute('transform', `rotate(${(i % 3) * 5 - 5})`);
    return group(at(task), 'box', box, shape('path', { d: TICK, class: 'tick' }));
  });
  const nose = shape('path', { d: NOSE });
  const word = shape('text', { y: WORD.above });
  word.textContent = you;
  const mark = group([0, 0], 'you', shape('circle', { r: 3 }), nose, word);
  pen.append(
    group(at(lighthouse), 'hill', shape('path', { d: HILL })),
    ...findTrees(plan, at).map(({ spot }) => group(spot, 'tree', shape('path', { d: TREE }))),
    ...boxes,
    mark,
  );
  return {
    view,
    get isReady() {
      return isReady;
    },
    async settle(scale) {
      const village = await toCanvas(paper() + drawVillage(plan, at), [WIDTH, HEIGHT], scale);
      view.replaceChildren(village, pen);
      isReady = true;
    },
    tick(done) {
      boxes.forEach((box, i) => {
        box.classList.toggle('is-done', done[i] ?? false);
      });
    },
    locate(visitor) {
      const spot = at(visitor);
      mark.setAttribute('transform', put(spot));
      word.setAttribute('y', `${spot[1] < WORD.high ? WORD.below : WORD.above}`);
      nose.setAttribute('transform', `rotate(${((-visitor.turn * 180) / Math.PI).toFixed(0)})`);
    },
  };
}
