interface Panel {
  /** Null hides it. */
  show(words: string | null): void;
}

/** The dark panel at the bottom. */
export function createPanel(): Panel {
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.ariaLive = 'polite';
  const report = document.createElement('p');
  panel.append(report);
  document.body.append(panel);
  return {
    show(words) {
      panel.hidden = words === null;
      if (report.textContent !== words) report.textContent = words;
    },
  };
}
