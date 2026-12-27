import type { WebGPURenderer } from 'three/webgpu';

/** WebGL cannot call back, so somebody has to look again and again whether the drawing is done. */
function waitForWebGl(gl: WebGL2RenderingContext): Promise<void> {
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  return new Promise((resolve) => {
    const look = () => {
      const isDone = !sync || gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED;
      if (!isDone && !gl.isContextLost()) return void setTimeout(look, 1);
      gl.deleteSync(sync);
      resolve();
    };
    look();
  });
}

/** Waits until the graphics card has drawn everything that it was told to draw. */
async function finishDrawing({ backend }: WebGPURenderer): Promise<void> {
  const { device, gl } = backend as { device?: GPUDevice; gl?: WebGL2RenderingContext };
  if (device) await device.queue.onSubmittedWorkDone();
  else if (gl) await waitForWebGl(gl);
}

/**
 * Measures how many milliseconds the graphics card needs for a picture. Call the function right after the picture
 * was sent to the card. It may still be busy with the one before, that time does not count.
 */
export function createCardClock(renderer: WebGPURenderer): () => Promise<number> {
  let isFreeAt = 0;
  return async () => {
    const sent = performance.now();
    await finishDrawing(renderer);
    const done = performance.now();
    const took = done - Math.max(sent, isFreeAt);
    isFreeAt = done;
    return took;
  };
}
