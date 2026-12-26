interface Words {
  readonly title: string;
  readonly tasks: readonly string[];
  readonly signature: string;
  readonly progress: (done: number, all: number) => string;
}

interface Checklist {
  /** Lays the note into the corner. */
  open(): void;
  /** Ticks what is done. */
  tick(done: readonly boolean[]): void;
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

/** The yellow note of Kirill in the corner: what the visitor should check, and how much of it is done. */
export function createChecklist(words: Words): Checklist {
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
  note.append(title, list, element('footer', words.signature));
  document.body.append(note);

  const tick = (done: readonly boolean[]) => {
    tasks.forEach(({ box }, i) => {
      box.checked = done[i] ?? false;
    });
    const text = words.progress(done.filter(Boolean).length, tasks.length);
    if (count.textContent !== text) count.textContent = text;
  };
  tick([]);
  return {
    open() {
      note.hidden = false;
    },
    tick,
  };
}
