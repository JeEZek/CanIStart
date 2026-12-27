import { CURTAIN, ONE_PICTURE } from '../../core/rehearsal.ts';
import type { Stage } from '../../core/stage.ts';
import type { Device } from './result.ts';

/** WebGPU often says only who has made the chip. WebGL knows its whole name, so it is asked too. */
function nameChip(adapter: GPUAdapterInfo | null): string {
  const { vendor = '', architecture = '', description = '' } = adapter ?? {};
  const gl = document.createElement('canvas').getContext('webgl2');
  const hasName = gl?.getExtension('WEBGL_debug_renderer_info');
  // Firefox tells the name without the extension.
  const name = gl?.getParameter(hasName ? hasName.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  const known = [name, description, `${vendor} ${architecture}`.trim()];
  return known.filter(Boolean).join(', ') || 'unknown';
}

const noted = (name: string) => performance.getEntriesByName(name).at(-1);
const rounded = (milliseconds = 0) => Math.round(milliseconds * 10) / 10;

/** Ask at the end of the tour, because it opens a second canvas for a moment. */
export function describeDevice({ renderer }: Stage): Device {
  const { backend, domElement } = renderer;
  const device = 'device' in backend && backend.device instanceof GPUDevice ? backend.device : null;
  return {
    browser: navigator.userAgent,
    system: device ? 'WebGPU' : 'WebGL 2',
    chip: nameChip(device?.adapterInfo ?? null),
    cores: navigator.hardwareConcurrency,
    windowWidth: innerWidth,
    windowHeight: innerHeight,
    density: devicePixelRatio,
    drawnWidth: domElement.width,
    drawnHeight: domElement.height,
    pictureMs: rounded(noted(ONE_PICTURE)?.duration),
    opensAfterMs: rounded(noted(CURTAIN)?.startTime),
  };
}
