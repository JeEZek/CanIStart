import { drawLine, type Point } from './ink.ts';

/** Everything that Kirill has drawn, in meters. X goes to the right, Z to the bottom. */
export interface Sketch {
  /** Half of a side of the square that the map shows. */
  readonly reach: number;
  readonly land: readonly Point[];
  readonly lake: readonly Point[];
  /** The middle of the village, and all roads. */
  readonly square: readonly Point[];
  readonly roads: readonly (readonly Point[])[];
  readonly hill: Point;
  readonly trees: readonly Point[];
  /** Where something has to be checked, in the order of the list. */
  readonly places: readonly Point[];
}

interface Visitor extends Point {
  readonly turn: number;
}

interface Drawing {
  readonly view: SVGSVGElement;
  tick(done: readonly boolean[]): void;
  /** Moves the mark that says where he is and where he looks. */
  locate(visitor: Visitor): void;
}

const SVG = 'http://www.w3.org/2000/svg';
const BOX = 7.4;
/** The word beside him stands above him, or below him where the paper ends. */
const WORD = { above: -5.4, below: 11, high: 13 };
const TREE = 'M-1.7 1.6L0-1.8L1.7 1.6M0 1.6V3';
const HILL = 'M-9 5Q-4-5 1-3Q6-6 10 5M0-4V-10H3V-4M-.8-10H3.8';
const TICK = 'M-2.6.2L-.6 2.6L3.4-3.4';
const NOSE = 'M-2 2.4L0 6.2L2 2.4Z';

function shape(tag: string, attributes: Record<string, string | number>): SVGElement {
  const one = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) one.setAttribute(name, `${value}`);
  return one;
}

const put = ({ x, z }: Point) => `translate(${x.toFixed(1)} ${z.toFixed(1)})`;

function group(point: Point, className: string, ...parts: SVGElement[]): SVGElement {
  const one = shape('g', { transform: put(point), class: className });
  one.append(...parts);
  return one;
}

/** The map on the back of the yellow note, drawn with the same pen. */
export function createDrawing(sketch: Sketch, name: string, you: string): Drawing {
  const { reach, land, lake, square, roads, hill, trees, places } = sketch;
  const view = document.createElementNS(SVG, 'svg');
  view.setAttribute('viewBox', `${-reach} ${-reach} ${reach * 2} ${reach * 2}`);
  view.setAttribute('role', 'img');
  view.ariaLabel = name;

  // Turned a little, like boxes that somebody has drawn by hand.
  const boxes = places.map((place, i) => {
    const box = shape('rect', { x: -BOX / 2, y: -BOX / 2, width: BOX, height: BOX, rx: 1 });
    box.setAttribute('transform', `rotate(${(i % 3) * 5 - 5})`);
    return group(place, 'box', box, shape('path', { d: TICK, class: 'tick' }));
  });
  const nose = shape('path', { d: NOSE });
  const word = shape('text', { y: WORD.above });
  word.textContent = you;
  const mark = group({ x: 0, z: 0 }, 'you', shape('circle', { r: 3 }), nose, word);
  view.append(
    shape('path', { d: drawLine(land, true), class: 'land' }),
    shape('path', { d: drawLine(lake, true), class: 'lake' }),
    ...roads.map((road) => shape('path', { d: drawLine(road), class: 'road' })),
    shape('path', { d: drawLine(square, true), class: 'square' }),
    group(hill, 'hill', shape('path', { d: HILL })),
    ...trees.map((tree) => group(tree, 'tree', shape('path', { d: TREE }))),
    ...boxes,
    mark,
  );
  return {
    view,
    tick(done) {
      boxes.forEach((box, i) => {
        box.classList.toggle('is-done', done[i] ?? false);
      });
    },
    locate(visitor) {
      mark.setAttribute('transform', put(visitor));
      word.setAttribute('y', `${visitor.z - WORD.high < -reach ? WORD.below : WORD.above}`);
      nose.setAttribute('transform', `rotate(${((-visitor.turn * 180) / Math.PI).toFixed(0)})`);
    },
  };
}
