/** The arrow of the robot in his program, with his name on it. */
interface Cursor {
  /** The orange box around what it carries, as in every program. Null takes it away. */
  hold(name: string, box: { x: number; y: number; wide: number; high: number } | null): void;
  /** `click` goes from 0 to 1 after a click. */
  show(x: number, y: number, click: number): void;
  hide(): void;
}

const ARROW =
  'M2 1.5v20.6l5.6-4.8 3.8 8.8 4.4-1.9-3.8-8.6h7.6z" fill="#14171c" stroke="#fff" stroke-width="1.8" stroke-linejoin="round';

export function createCursor(name: string): Cursor {
  const cursor = document.createElement('div');
  cursor.className = 'cursor';
  cursor.ariaHidden = 'true';
  cursor.hidden = true;
  cursor.innerHTML = `<i></i><svg viewBox="0 0 24 28" width="42" height="49"><path d="${ARROW}"/></svg><b>${name}</b>`;
  document.body.append(cursor);
  const ripple = cursor.querySelector('i');
  const frame = document.createElement('div');
  frame.className = 'held';
  frame.ariaHidden = 'true';
  frame.hidden = true;
  frame.innerHTML = '<i></i><i></i><i></i><i></i><span></span>';
  document.body.append(frame);
  const label = frame.querySelector('span');
  return {
    hold(held, box) {
      frame.hidden = box === null;
      if (!box) return;
      if (label && label.textContent !== held) label.textContent = held;
      frame.style.transform = `translate(${box.x - box.wide / 2}px, ${box.y - box.high}px)`;
      frame.style.width = `${box.wide}px`;
      frame.style.height = `${box.high}px`;
    },
    show(x, y, click) {
      cursor.hidden = false;
      const isDown = click > 0 && click < 0.3;
      cursor.style.transform = `translate(${x}px, ${y}px) scale(${isDown ? 0.86 : 1})`;
      if (!ripple) return;
      ripple.style.opacity = click > 0 && click < 1 ? `${1 - click}` : '0';
      ripple.style.transform = `scale(${0.2 + click * 2})`;
    },
    hide() {
      cursor.hidden = true;
    },
  };
}
