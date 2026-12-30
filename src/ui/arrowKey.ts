/** One large orange key that shows which arrow is right at this moment. */
interface ArrowKey {
  /** `to` is -1 for left and 1 for right, null takes it away. `isDown`: he has pressed it in time. */
  step(arrow: { readonly to: number; readonly isDown: boolean } | null): void;
  /** Its middle in the picture, in pixels. */
  draw(x: number, y: number): void;
}

export function createArrowKey(): ArrowKey {
  const key = document.createElement('kbd');
  key.className = 'arrow-key';
  key.ariaHidden = 'true';
  document.body.append(key);
  let to = 0;
  return {
    step(arrow) {
      key.classList.toggle('is-shown', arrow !== null);
      key.classList.toggle('is-down', arrow?.isDown === true);
      if (!arrow || arrow.to === to) return;
      to = arrow.to;
      key.textContent = to < 0 ? '←' : '→';
      // It pops up anew on the other side.
      key.getAnimations().forEach((one) => {
        one.cancel();
      });
      key.animate([{ scale: 0.5 }, { scale: 1.15 }, { scale: 1 }], { duration: 180 });
    },
    draw(x, y) {
      key.style.translate = `${x}px ${y}px`;
    },
  };
}
