/** The wheel turns through everything with about this many pixels. */
const WHOLE = 1000;
/** Some browsers count lines instead of pixels. */
const LINE = 33;

/** How far the wheel of the mouse has been turned, from 0 to 1. Two fingers on a trackpad do the same. */
export function listenToWheel(canvas: HTMLElement, start: number): () => number {
  let turned = start;
  canvas.addEventListener(
    'wheel',
    (event) => {
      // Otherwise a pinch on a trackpad would make the page larger.
      event.preventDefault();
      const pixels = event.deltaY * (event.deltaMode === 0 ? 1 : LINE);
      turned = Math.min(1, Math.max(0, turned + pixels / WHOLE));
    },
    { passive: false },
  );
  return () => turned;
}
