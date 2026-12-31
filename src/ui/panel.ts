import { isShortcut } from '../core/input.ts';

interface Answer {
  readonly text: string;
  readonly choose: () => void;
}

interface Task {
  readonly state: 'done' | 'now' | 'next';
  readonly text: string;
  readonly took?: string;
}

export interface Words {
  /** What was asked before, and when. */
  readonly asked?: string;
  readonly when?: string;
  /** His list. Then the report is how long he has been busy with what he is doing now. */
  readonly tasks?: readonly Task[];
  readonly report: string;
  readonly question?: string;
  readonly answers?: readonly Answer[];
}

interface Panel {
  /** Null hides it. */
  show(words: Words | null): void;
  /** Changes only the report. The answers stay, somebody may be about to press one. */
  report(text: string): void;
}

function line(tag: string, className: string, text: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

/** The list of the robot. `time` stands behind what he is doing now. */
function createTasks(tasks: readonly Task[], time: HTMLElement): HTMLElement {
  const list = line('ol', 'tasks', '');
  for (const { state, text, took } of tasks) {
    const item = line('li', state, '');
    item.append(line('i', '', ''), line('span', '', text));
    if (state === 'now') {
      item.ariaCurrent = 'step';
      item.append(time);
    }
    if (took) item.append(line('span', 'took', took));
    list.append(item);
  }
  return list;
}

/**
 * The dark panel of the robot at the bottom. Answers can be clicked or chosen with the keys 1, 2, 3 and Enter.
 * While `isPaused` says yes, the keys belong to something else.
 */
export function createPanel(isPaused: () => boolean): Panel {
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.ariaLive = 'polite';
  // Until he says something it would be an empty box.
  panel.hidden = true;
  document.body.append(panel);
  let reported = line('p', 'report', '');

  addEventListener('keydown', (event) => {
    // Nobody answers a question that he does not see, for example while the world is still loading.
    if (!panel.checkVisibility({ visibilityProperty: true })) return;
    if (event.repeat || isShortcut(event) || isPaused()) return;
    const isEnter = event.key === 'Enter';
    // What has the focus may answer to Enter itself: a button, a link, the title of the yellow list.
    const { target } = event;
    if (isEnter && target instanceof Element && target.closest('button, a, summary')) return;
    const buttons = panel.querySelectorAll<HTMLElement>('.answer');
    buttons[isEnter ? 0 : Number(event.key) - 1]?.click();
  });

  return {
    show(words) {
      panel.hidden = words === null;
      const { asked, when, tasks, report, question, answers = [] } = words ?? { report: '' };
      reported = tasks ? line('span', 'took', report) : line('p', 'report', report);
      const lines = [tasks ? createTasks(tasks, reported) : reported];
      if (asked) {
        const first = line('p', 'asked', asked);
        if (when) first.append(line('span', 'when', when));
        lines.unshift(first);
      }
      if (question) lines.push(line('h1', 'question', question));
      answers.forEach(({ text, choose }, i) => {
        const button = line('button', 'answer', `${i + 1}. ${text}`);
        button.addEventListener('click', choose);
        lines.push(button);
      });
      panel.replaceChildren(...lines);
    },
    report(text) {
      if (reported.textContent === text) return;
      // It has been read out once. Nobody wants to hear a clock every second.
      reported.ariaLive = 'off';
      reported.textContent = text;
    },
  };
}
