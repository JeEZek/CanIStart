interface Words {
  readonly title: string;
  readonly tasks: readonly string[];
  readonly signature: string;
}

interface Checklist {
  /** Lays the note into the corner. */
  open(): void;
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

/** One line with an empty box. Nobody can tick it with the mouse. */
function createTask(text: string): HTMLLIElement {
  const box = element('input');
  box.type = 'checkbox';
  box.disabled = true;
  const label = element('label');
  label.append(box, text);
  const line = element('li');
  line.append(label);
  return line;
}

/** The yellow note of Kirill in the corner: what the visitor should check. */
export function createChecklist(words: Words): Checklist {
  const list = element('ul');
  list.append(...words.tasks.map(createTask));
  const note = element('details');
  note.className = 'checklist';
  note.open = matchMedia(HAS_ROOM).matches;
  note.hidden = true;
  note.append(element('summary', words.title), list, element('footer', words.signature));
  document.body.append(note);

  return {
    open() {
      note.hidden = false;
    },
  };
}
