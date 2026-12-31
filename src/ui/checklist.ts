interface Words {
  readonly title: string;
  readonly tasks: readonly string[];
  /** What the button says that leaves the rest to somebody else. */
  readonly help: string;
  readonly signature: string;
  /** What opens the map: a key, or a tap on the note. */
  readonly key: string;
  readonly map: string;
  /** What the folded note says if it shows the map. Without it, it opens like every note. */
  readonly way: string | null;
  readonly progress: (done: number, all: number) => string;
}

interface Checklist {
  /** Lays the note into the corner. */
  open(): void;
  /** Says how one gets the map, but only while there is one. */
  offerMap(isThere: boolean): void;
  /** Leaves only a slip with the number. */
  fold(): void;
  /** The same, but only on a small screen. */
  makeRoom(): void;
  /** Ticks what is done. */
  tick(done: readonly boolean[]): void;
  /** Offers to leave the rest to somebody else, or takes the offer back. The first time the note opens for it. */
  offerHelp(isOffered: boolean): void;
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
 * A click on it asks for the map.
 */
export function createChecklist(words: Words, onHelp: () => void, onMap: () => void): Checklist {
  const room = matchMedia(HAS_ROOM);
  const count = element('span');
  count.ariaLive = 'polite';
  const title = element('summary', words.title);
  title.append(count);
  // A press on the folded note shows the map, and nobody can hear a map. So its title also says what is still to do.
  const rest = Object.assign(element('span'), { id: 'rest', hidden: true });
  if (words.way) {
    title.append(Object.assign(element('span', words.way), { className: 'way' }), rest);
    title.setAttribute('aria-describedby', rest.id);
  }
  const list = element('ul');
  const tasks = words.tasks.map(createTask);
  list.append(...tasks.map(({ line }) => line));
  const help = element('button', words.help);
  help.type = 'button';
  help.hidden = true;
  help.addEventListener('click', (event) => {
    // This click is not for the map.
    event.stopPropagation();
    // Otherwise Space, which is a jump, would press it again.
    help.blur();
    onHelp();
  });
  const note = element('details');
  note.className = 'checklist';
  note.open = room.matches;
  note.hidden = true;
  const opens = element('span');
  opens.append(element('kbd', words.key), words.map);
  // Whoever listens to the page has the list and needs no map.
  opens.ariaHidden = 'true';
  const foot = element('footer');
  foot.append(opens, element('span', words.signature));
  note.append(title, list, help, foot);
  document.body.append(note);

  note.addEventListener('click', (event) => {
    // Space is a jump, so the title does not keep the focus either.
    title.blur();
    const isTitle = event.target instanceof Node && title.contains(event.target);
    // On a small screen its title also folds it again, so that it hides nothing.
    if (note.open ? isTitle && !room.matches : words.way === null) return;
    event.preventDefault();
    onMap();
  });

  const tick = (done: readonly boolean[]) => {
    tasks.forEach(({ box }, i) => {
      box.checked = done[i] ?? false;
    });
    rest.textContent = words.tasks.filter((_, i) => !done[i]).join(', ');
    const text = words.progress(done.filter(Boolean).length, tasks.length);
    if (count.textContent !== text) count.textContent = text;
  };
  tick([]);
  let wasOffered = false;
  return {
    open() {
      note.hidden = false;
    },
    offerMap(isThere) {
      note.classList.toggle('has-map', isThere);
    },
    fold() {
      note.open = false;
    },
    makeRoom() {
      note.open &&= matchMedia(HAS_ROOM).matches;
    },
    tick,
    offerHelp(isOffered) {
      help.hidden = !isOffered;
      if (!isOffered || wasOffered) return;
      wasOffered = true;
      note.open = true;
    },
  };
}
