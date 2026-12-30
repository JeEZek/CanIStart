/** The tools at the left side, in the order in which the robot needs them. */
const TOOLS = {
  arrow: '<path d="M6 3l12 9-5 1.4 3 6-2.6 1.2-3-6L6 18z"/>',
  frame: '<path d="M5 5h14v14H5zM3 5h4M5 3v4M17 5h4M19 3v4M3 19h4M5 17v4M17 19h4M19 17v4"/>',
  pull: '<path d="M4 20h16M12 16V4M7 9l5-5 5 5"/>',
  pen: '<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>',
  press: '<path d="M4 6h16M12 9v11M7 15l5 5 5-5"/>',
  brush: '<path d="M20 3L10 13M10 13c-3-1-5 1-5 4 0 2-1 3-2 3 4 1 9 1 9-4z"/>',
  stamp: '<path d="M9 13c0-3-2-4-2-6a5 5 0 0 1 10 0c0 2-2 3-2 6zM5 13h14v4H5zM5 21h14"/>',
} as const;
export type Tool = keyof typeof TOOLS;

/** What is written in it. */
interface Look {
  readonly title: string;
  /** The names of the three numbers in the list. */
  readonly rows: readonly [string, string, string];
  readonly menu: readonly string[];
  /** The word of the menu that the arrow takes. */
  readonly chosen: string;
}

interface Editor {
  /** From 0, it is outside of the picture, to 1, it is in its place. The line at the lower edge can go earlier. */
  show(part: number, line?: number): void;
  /** The numbers of the list. That of the mistakes never changes. */
  tell(objects: number, trees: number): void;
  /** The line at the lower edge. */
  say(status: string): void;
  take(tool: Tool): void;
  /** The small menu of the arrow. `chosen` is the word under it. Null closes it. */
  menu(at: { readonly x: number; readonly y: number } | null, isChosen: boolean): void;
  press(isDown: boolean): void;
  /** The middle of the button that lets the colour begin. */
  readonly button: { readonly x: number; readonly y: number };
  /** The middle of a tool. */
  toolAt(tool: Tool): { readonly x: number; readonly y: number };
}

function add(name: string, html: string): HTMLElement {
  const one = document.createElement('div');
  one.className = `editor editor-${name}`;
  one.ariaHidden = 'true';
  one.innerHTML = html;
  document.body.append(one);
  return one;
}

function middleOf(one: Element | null | undefined) {
  const { left = 0, top = 0, width = 0, height = 0 } = one?.getBoundingClientRect() ?? {};
  return { x: left + width / 2, y: top + height / 2 };
}

const icon = (path: string) => `<svg viewBox="0 0 24 24">${path}</svg>`;
const number = (value: number) => value.toLocaleString('en-US');

/**
 * The very light frame of a 3D program. Everything in it only shows what the robot does, nobody can press it. Whoever
 * listens to the page does not hear of it: the panel says what one has to know.
 */
export function createEditor({ title, rows, menu: words, chosen }: Look): Editor {
  const bar = add(
    'bar',
    `<i></i><i></i><i></i><b>${title}</b><span class="render">▶ Render</span>`,
  );
  const tools = add('tools', Object.values(TOOLS).map(icon).join(''));
  const list = add(
    'list',
    `<h2>Scene</h2><p>${rows[0]} <b>1</b></p><p>${rows[1]} <b>0</b></p><p class="mistakes">${rows[2]} <b>0</b></p>`,
  );
  const line = add('line', '');
  const menu = add(
    'menu',
    words
      .map((word) => `<span class="${word === chosen ? word.toLowerCase() : ''}">${word}</span>`)
      .join(''),
  );
  // It only comes when the robot needs it.
  for (const one of [bar, tools, list, line, menu]) one.hidden = true;
  const [objects, trees] = list.querySelectorAll('b');
  const render = bar.querySelector<HTMLElement>('.render');
  const names = Object.keys(TOOLS);
  let shown = -1;
  let lined = -1;
  let taken = '';
  return {
    show(part, low = part) {
      if (part === shown && low === lined) return;
      shown = part;
      lined = low;
      const away = 1 - part;
      for (const one of [bar, tools, list]) one.hidden = part === 0;
      line.hidden = low === 0;
      bar.style.transform = `translateY(${-110 * away}%)`;
      line.style.transform = `translateY(${110 * (1 - low)}%)`;
      tools.style.transform = `translateX(${-180 * away}%)`;
      list.style.transform = `translateX(${130 * away}%)`;
      document.body.style.setProperty('--editor', `${part}`);
      document.body.style.setProperty('--editor-line', `${low}`);
    },
    tell(all, planted) {
      if (objects) objects.textContent = number(all);
      if (trees) trees.textContent = number(planted);
    },
    say(status) {
      if (line.textContent !== status) line.textContent = status;
    },
    take(tool) {
      if (tool === taken) return;
      taken = tool;
      [...tools.children].forEach((one, i) => {
        one.classList.toggle('is-taken', names[i] === tool);
      });
    },
    menu(at, isChosen) {
      menu.hidden = at === null;
      if (at) menu.style.transform = `translate(${at.x}px, ${at.y}px)`;
      menu.classList.toggle('is-chosen', isChosen);
    },
    press(isDown) {
      render?.classList.toggle('is-down', isDown);
    },
    get button() {
      return middleOf(render);
    },
    toolAt: (tool) => middleOf(tools.children[names.indexOf(tool)]),
  };
}
