import { smooth } from '../core/curves.ts';

interface Place {
  readonly x: number;
  readonly y: number;
}

interface Slap {
  /** `since` are the seconds from the moment when it appears, before that they are below 0. */
  draw(since: number): void;
}

/** It falls, sticks for a while and flies away. */
const TIMES = { falls: 0.13, sticks: 0.95, flies: 0.55 };
export const SLAP_SECONDS = TIMES.sticks + TIMES.flies;
const SIZE = { width: 214, height: 124 };
/** Its middle when it lies in its corner. There it opens as the list. */
const CORNER: Place = { x: 128, y: 138 };
/** One still sees the words a little above its upper edge. */
const LOWER = 14;

/** The middle of these words in the panel of the robot. */
function find(words: string): Place | null {
  const report = document.querySelector('.panel .report')?.firstChild;
  const from = report?.textContent?.indexOf(words) ?? -1;
  if (!report || from < 0) return null;
  const range = document.createRange();
  range.setStart(report, from);
  range.setEnd(report, from + words.length);
  const { left, top, width, height } = range.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 - LOWER };
}

/** The yellow note of Kirill: it slaps onto the words `covers` of the robot and then flies into its corner. */
export function createSlap(text: string, signature: string, covers: string): Slap {
  const note = document.createElement('div');
  note.className = 'slap';
  note.hidden = true;
  const words = document.createElement('b');
  words.textContent = text;
  const name = document.createElement('span');
  name.textContent = signature;
  note.append(words, name);
  document.body.append(note);
  let word = CORNER;
  return {
    draw(since) {
      note.hidden = since <= 0 || since >= SLAP_SECONDS;
      if (note.hidden) return;
      if (since < TIMES.sticks) word = find(covers) ?? word;
      const left = Math.max(0, 1 - since / TIMES.falls);
      const hit = Math.max(0, since - TIMES.falls);
      const shakes = Math.exp(-hit * 9) * Math.sin(hit * 34);
      const gone = smooth((since - TIMES.sticks) / TIMES.flies);
      const lifts = 4 * gone * (1 - gone) * 90;
      // On a narrow phone it stays inside of the screen.
      const from = Math.min(word.x, innerWidth - SIZE.width / 2 - 8);
      const x = from + (CORNER.x - from) * gone - left * 90;
      const y = word.y + (CORNER.y - word.y) * gone - left * 150 - lifts;
      const turn = -5 + 3.8 * gone + shakes * 5 - left * 16;
      const size = 1 + left * 1.5 + 0.1 * gone + shakes * 0.05;
      note.style.opacity = `${1 - left * 0.6}`;
      note.style.transform = `translate(${x - SIZE.width / 2}px, ${y - SIZE.height / 2}px) rotate(${turn}deg) scale(${size})`;
    },
  };
}
