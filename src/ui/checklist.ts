import { isShortcut } from '../core/input.ts';
import { createMap, type Sketch } from './map.ts';

interface Words {
  readonly title: string;
  readonly tasks: readonly string[];
  readonly signature: string;
  /** The button that turns the note over says what is on the other side. */
  readonly map: string;
  readonly list: string;
  /** Stands on the map beside the visitor. */
  readonly you: string;
  readonly progress: (done: number, all: number) => string;
}

interface Checklist {
  /** Lays the note into the corner. */
  open(): void;
  /** Puts the map away, if it is up. */
  showList(): void;
  /** Leaves only a slip with the number. */
  fold(): void;
  /** Ticks what is done. */
  tick(done: readonly boolean[]): void;
  /** Where the visitor is, for the map on the back. */
  locate(visitor: { readonly x: number; readonly z: number; readonly turn: number }): void;
}

/** On a small screen the note begins folded, one tap opens it. */
const HAS_ROOM = '(min-width: 800px) and (min-height: 500px)';

function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  text = '',
): HTMLElementTagNameMap[Tag] {
  const one = document.createElement(tag);
  one.textContent = text;
  return one;
}

/** One line with an empty box. Nobody can tick it with the mouse, only by repairing the thing. */
function createTask(text: string): { line: HTMLLIElement; box: HTMLInputElement } {
  const box = element('input');
  box.type = 'checkbox';
  box.disabled = true;
  const label = element('label');
  label.append(box, text);
  const line = element('li');
  line.append(label);
  return { line, box };
}

/**
 * The yellow note of Kirill in the corner: what the visitor should check, and how much of it is done.
 * On its back there is a map. The button or the key M turns it over.
 */
export function createChecklist(words: Words, sketch: Sketch, isPaused: () => boolean): Checklist {
  const count = element('span');
  count.ariaLive = 'polite';
  const title = element('summary', words.title);
  title.append(count);
  const list = element('ul');
  const tasks = words.tasks.map(createTask);
  list.append(...tasks.map(({ line }) => line));
  const note = element('details');
  note.className = 'checklist';
  note.open = matchMedia(HAS_ROOM).matches;
  note.hidden = true;
  const map = createMap(sketch, words.map, words.you);
  map.view.classList.add('map');
  const turn = element('button', words.map);
  turn.type = 'button';
  turn.className = 'turn';
  const foot = element('footer');
  foot.append(turn, element('span', words.signature));
  note.append(title, list, map.view, foot);
  document.body.append(note);

  const turnTo = (isMap: boolean) => {
    note.classList.toggle('is-map', isMap);
    note.classList.toggle('is-list', !isMap);
    turn.textContent = isMap ? words.list : words.map;
  };
  const isMapUp = () => note.classList.contains('is-map');
  const turnOver = () => {
    turnTo(!isMapUp());
    note.open = true;
  };
  turn.addEventListener('click', () => {
    // Otherwise Space, which is a jump, would press it again.
    turn.blur();
    turnOver();
  });
  addEventListener('keydown', (event) => {
    const isAsked = event.code === 'KeyM' && !event.repeat && !isShortcut(event);
    if (isAsked && !note.hidden && !isPaused()) turnOver();
  });

  const tick = (done: readonly boolean[]) => {
    tasks.forEach(({ box }, i) => {
      box.checked = done[i] ?? false;
    });
    map.tick(done);
    const text = words.progress(done.filter(Boolean).length, tasks.length);
    if (count.textContent !== text) count.textContent = text;
  };
  tick([]);
  return {
    open() {
      note.hidden = false;
    },
    showList() {
      if (isMapUp()) turnTo(false);
    },
    fold() {
      note.open = false;
    },
    tick,
    locate(visitor) {
      if (note.open && isMapUp()) map.locate(visitor);
    },
  };
}
