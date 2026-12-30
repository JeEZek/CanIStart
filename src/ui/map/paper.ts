import { PAPER, PATTERNS } from './crayons.ts';
import { HEIGHT, WIDTH } from './plan.ts';

/** The handwriting of Kirill, the same as on his note. */
export const HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';

const DARK = '#7a4a00';
const WHOLE = 'filterUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1200"';

/** Nobody has a ruler, a crayon leaves out the valleys of the paper, and yellow paper has fibres. */
const FILTERS = `
<filter id="wobble" ${WHOLE}><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="crayon" ${WHOLE}><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="s"/><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4 3.3"/><feComposite in="s" operator="in"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .02  0 0 0 .5 -.2"/></filter>
<filter id="fibre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03 .11" numOctaves="4" seed="21"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .26  0 0 0 0 .02  0 0 0 .75 -.33"/></filter>`;

type Stop = readonly [at: number, colour: string, opacity: number];
const gradient = (id: string, x2: number, y2: number, stops: readonly Stop[]): string => {
  const all = stops.map(
    ([at, colour, opacity]) =>
      `<stop offset="${at}" stop-color="${colour}" stop-opacity="${opacity}"/>`,
  );
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${all.join('')}</linearGradient>`;
};
/** On one side of a fold the paper is darker, on the other one it is brighter. */
const fold = (id: string, x: number, y: number): string =>
  gradient(`${id}-dark`, x, y, [
    [0, DARK, 0],
    [1, DARK, 0.17],
  ]) +
  gradient(`${id}-light`, x, y, [
    [0, '#fff', 0.36],
    [1, '#fff', 0],
  ]);

const DEFS = `<defs>${FILTERS}${PATTERNS}
${gradient('paper', 0.6, 1, [
  [0, '#ffe071', 1],
  [0.55, PAPER, 1],
  [1, '#f8c93c', 1],
])}${fold('across', 1, 0)}${fold('down', 0, 1)}</defs>`;

/** Yellow paper. Somebody has carried it in his pocket, folded once in both directions. */
export function paper(): string {
  const whole = `width="${WIDTH}" height="${HEIGHT}"`;
  const [x, y] = [WIDTH / 2, HEIGHT / 2];
  return (
    `<rect ${whole} fill="url(#paper)"/>` +
    `<rect ${whole} filter="url(#fibre)" opacity=".5"/><rect ${whole} filter="url(#grain)" opacity=".5"/>` +
    `<rect x="${x - 10}" width="10" height="${HEIGHT}" fill="url(#across-dark)"/><rect x="${x}" width="10" height="${HEIGHT}" fill="url(#across-light)"/>` +
    `<rect y="${y - 10}" width="${WIDTH}" height="10" fill="url(#down-dark)"/><rect y="${y}" width="${WIDTH}" height="10" fill="url(#down-light)"/>`
  );
}

/** An empty picture, and the pen that draws on it. */
export function blank(width = 0, height = 0): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  return canvas.getContext('2d') as CanvasRenderingContext2D;
}

/** Makes a picture out of a drawing of this size. */
export async function toCanvas(
  drawing: string,
  [wide, high]: readonly [wide: number, high: number],
  scale: number,
): Promise<HTMLCanvasElement> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${high}" viewBox="0 0 ${wide} ${high}" font-family='${HAND}' font-weight="700" stroke-linecap="round" stroke-linejoin="round">${DEFS}${drawing}</svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const pen = blank(Math.round(wide * scale), Math.round(high * scale));
  pen.drawImage(image, 0, 0, pen.canvas.width, pen.canvas.height);
  return pen.canvas;
}
