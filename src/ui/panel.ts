import { isShortcut } from '../core/input.ts';

interface Answer {
  readonly text: string;
  readonly choose: () => void;
}

export interface Words {
  /** What was asked before. */
  readonly asked?: string;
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

/**
 * The dark panel of the robot at the bottom. Answers can be clicked or chosen with the keys 1, 2, 3 and Enter.
 * While `isPaused` says yes, the keys belong to something else.
 */
export function createPanel(isPaused: () => boolean): Panel {
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.ariaLive = 'polite';
  document.body.append(panel);
  let reported = line('p', 'report', '');
  let answers: readonly Answer[] = [];

  addEventListener('keydown', (event) => {
    // Nobody answers a question that he does not see, for example while the world is still loading.
    if (!panel.checkVisibility({ visibilityProperty: true })) return;
    if (event.repeat || isShortcut(event) || isPaused()) return;
    const isEnter = event.key === 'Enter';
    // What has the focus may answer to Enter itself: a button, a link, the title of the yellow list.
    const { target } = event;
    if (isEnter && target instanceof Element && target.closest('button, a, summary')) return;
    answers[isEnter ? 0 : Number(event.key) - 1]?.choose();
  });

  return {
    show(words) {
      panel.hidden = words === null;
      const { asked, report, question, answers: next = [] } = words ?? { report: '' };
      answers = next;
      reported = line('p', 'report', report);
      const lines = [reported];
      if (asked) lines.unshift(line('p', 'asked', asked));
      if (question) lines.push(line('h1', 'question', question));
      next.forEach(({ text, choose }, i) => {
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
