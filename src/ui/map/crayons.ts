/** What Kirill draws with. Every drawing is an SVG: crayon below, ink on top. */
export const INK = '#1f2a30';
export const PAPER = '#ffd84d';

export const CRAYONS = {
  forest: '#5f9a3c',
  fir: '#2f7348',
  meadow: '#a9bf3f',
  autumn: '#ee8a24',
  red: '#dc4630',
  blue: '#4aa3d8',
  pink: '#ff8f6b',
  brown: '#a8713d',
  wood: '#c98f4e',
  purple: '#7d5ac9',
  white: '#fffaf0',
  cream: '#fff0bd',
  skin: '#f6bd8f',
  gold: '#f2a81d',
  green: '#3f8f5a',
  grey: '#8b9297',
  dark: '#4a545b',
} as const;

/** The strokes of a crayon: a thin colour everywhere and thicker lines on it. */
export const PATTERNS = Object.entries(CRAYONS)
  .map(
    ([name, colour], i) =>
      `<pattern id="c-${name}" width="9" height="6.4" patternUnits="userSpaceOnUse" patternTransform="rotate(${-38 + (i % 3) * 7})">` +
      `<rect width="9" height="6.4" fill="${colour}" opacity="${name === 'white' || name === 'cream' ? 0.9 : 0.62}"/>` +
      `<rect width="9" height="3.7" fill="${colour}" opacity=".62"/></pattern>`,
  )
  .join('');
