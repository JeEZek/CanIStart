/** The keys one plays with, at the lower edge of the picture. */
interface Keys {
  /** Shows only what he has not done yet. */
  show(run: boolean, jump: boolean): void;
}

interface Words {
  /** What stands below the keys that make him run, and below the long one. */
  readonly run: string;
  readonly jump: string;
  /** What stands on the long one. */
  readonly space: string;
  /** The same as a sentence, for whoever listens to the page. */
  readonly heard: string;
}

/** Both make him run the same way, so they stand on the same key. */
const ARROWS = [
  ['W', '↑'],
  ['A', '←'],
  ['S', '↓'],
  ['D', '→'],
] as const;

function createGroup(word: string, keys: readonly (readonly string[])[]): HTMLElement {
  const group = document.createElement('div');
  const all = document.createElement('span');
  for (const [letter = '', sign = ''] of keys) {
    const key = document.createElement('kbd');
    key.append(Object.assign(document.createElement('b'), { textContent: letter }), sign);
    all.append(key);
  }
  group.ariaHidden = 'true';
  group.append(all, word);
  return group;
}

export function createKeys({ run, jump, space, heard }: Words): Keys {
  const view = document.createElement('section');
  const sentence = document.createElement('p');
  const running = createGroup(run, ARROWS);
  const jumping = createGroup(jump, [['', space]]);
  view.className = 'keys';
  view.ariaLive = 'polite';
  view.append(sentence, running, jumping);
  document.body.append(view);
  let shown = '';
  return {
    show(runs, jumps) {
      const now = `${runs} ${jumps}`;
      if (now === shown) return;
      shown = now;
      running.classList.toggle('is-shown', runs);
      jumping.classList.toggle('is-shown', jumps);
      sentence.textContent = runs || jumps ? heard : '';
    },
  };
}
