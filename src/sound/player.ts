import type { Output } from './output.ts';
import type { Ready } from './takes.ts';

interface How {
  readonly loud: number;
  /** From -1 on the left to 1 on the right. */
  readonly side: number;
  /** 1 is as it was made, 2 is an octave higher. */
  readonly pitch: number;
  /** So much of it goes through the open air once more. */
  readonly echo: number;
  /** After so many seconds. */
  readonly later: number;
}

/** Sends one take to the loudspeaker. When it is over nothing of it is left. */
export function playOnce({ context, loud, air }: Output, { buffer, begins }: Ready, how: How) {
  const source = new AudioBufferSourceNode(context, { buffer, playbackRate: how.pitch });
  const gain = new GainNode(context, { gain: how.loud });
  const pan = new StereoPannerNode(context, { pan: how.side });
  const echo = new GainNode(context, { gain: how.echo });
  source.connect(gain).connect(pan).connect(loud);
  pan.connect(echo).connect(air);
  source.onended = () => {
    pan.disconnect();
    echo.disconnect();
  };
  source.start(context.currentTime + how.later, begins);
}
