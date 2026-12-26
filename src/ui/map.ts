import { drawLine, type Point } from './ink.ts';

/** Everything that Kirill has drawn, in meters. X goes to the right, Z to the bottom. */
export interface Sketch {
  /** Half of a side of the square that the map shows. */
  readonly reach: number;
  readonly land: readonly Point[];
  readonly lake: readonly Point[];
  readonly trail: readonly Point[];
  readonly hill: Point;
  readonly trees: readonly Point[];
  /** Where something has to be checked, in the order of the list. */
  readonly places: readonly Point[];
}

interface MapView {
  readonly view: SVGSVGElement;
  tick(done: readonly boolean[]): void;
}

const SVG = 'http://www.w3.org/2000/svg';
const BOX = 7.4;
const TREE = 'M-1.7 1.6L0-1.8L1.7 1.6M0 1.6V3';
const HILL = 'M-9 5Q-4-5 1-3Q6-6 10 5M0-4V-10H3V-4M-.8-10H3.8';
const TICK = 'M-2.6.2L-.6 2.6L3.4-3.4';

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
export function createMap(sketch: Sketch, name: string): MapView {
  const { reach, land, lake, trail, hill, trees, places } = sketch;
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
  view.append(
    shape('path', { d: drawLine(land, true), class: 'land' }),
    shape('path', { d: drawLine(lake, true), class: 'lake' }),
    shape('path', { d: drawLine(trail), class: 'trail' }),
    group(hill, 'hill', shape('path', { d: HILL })),
    ...trees.map((tree) => group(tree, 'tree', shape('path', { d: TREE }))),
    ...boxes,
  );
  return {
    view,
    tick(done) {
      boxes.forEach((box, i) => {
        box.classList.toggle('is-done', done[i] ?? false);
      });
    },
  };
}
