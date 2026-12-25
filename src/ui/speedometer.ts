import type { Stage } from '../core/stage.ts';

const PERIOD_MS = 500;

/** Shows how fast the site runs on this device. Open the page with ?speed to see it. */
export function showSpeed({ renderer }: Stage): void {
  const sign = document.createElement('output');
  sign.className = 'speed';
  document.body.append(sign);

  const system = 'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL 2';
  let framesBefore = renderer.info.frame;
  let timeBefore = performance.now();
  setInterval(() => {
    const { frame, render } = renderer.info;
    const now = performance.now();
    const perSecond = Math.round(((frame - framesBefore) * 1000) / (now - timeBefore));
    sign.value = `${perSecond} frames per second, ${render.drawCalls} draw calls, ${render.triangles} triangles, ${system}`;
    framesBefore = frame;
    timeBefore = now;
  }, PERIOD_MS);
}
