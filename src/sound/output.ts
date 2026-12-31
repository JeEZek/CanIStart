import { createDice } from './drawn/wave.ts';

const LOUD = 0.8;
/** So quickly it gets quiet when somebody turns it off. At once would be a click. */
const TURNS = 0.03;
/** Whatever is louder than this is held down, so that nothing is ever too loud, however much happens at once. */
const LIMIT = { threshold: -6, ratio: 12, attack: 0.002, release: 0.12 };
/** So much of everything goes through the open air once more. */
const AIR = 0.16;
const ECHO = { seconds: 0.7, fades: 8.5, comes: 0.012 };
/** The browser needs so many seconds until it plays. What happens in this time is heard a moment later. */
const WAKES = 0.4;

export interface Output {
  readonly context: AudioContext;
  /** Everything that is played goes in here, and what gets an echo also in the air. */
  readonly loud: AudioNode;
  readonly air: AudioNode;
  /** Is there somebody who hears it? */
  readonly isAwake: boolean;
  /** Somebody has pressed something. Only then a browser plays, and after a break it wants to be asked again. */
  wake(): void;
  turn(isOn: boolean): void;
}

/** The echo of an evening outside: short, dark and soft. */
function openAir(context: BaseAudioContext): AudioBuffer {
  const { sampleRate } = context;
  const dice = createDice(7);
  const buffer = context.createBuffer(2, Math.round(ECHO.seconds * sampleRate), sampleRate);
  for (const channel of [0, 1]) {
    const data = buffer.getChannelData(channel);
    let soft = 0;
    for (let i = 0; i < data.length; i++) {
      const now = i / sampleRate;
      soft += (dice() * 2 - 1 - soft) * (0.34 * Math.exp(-now * 3) + 0.03);
      data[i] = soft * Math.exp(-now * ECHO.fades) * Math.min(1, now / ECHO.comes);
    }
  }
  return buffer;
}

/** The way to the loudspeaker. It may only be opened after somebody has pressed something. */
export function openOutput(): Output {
  const context = new AudioContext({ latencyHint: 'interactive' });
  const loud = new GainNode(context, { gain: LOUD });
  loud.connect(new DynamicsCompressorNode(context, LIMIT)).connect(context.destination);
  const air = new GainNode(context, { gain: AIR });
  air.connect(new ConvolverNode(context, { buffer: openAir(context) })).connect(loud);
  let woken = 0;
  return {
    context,
    loud,
    air,
    get isAwake() {
      return context.state === 'running' || performance.now() / 1000 - woken < WAKES;
    },
    wake() {
      if (context.state === 'running') return;
      woken = performance.now() / 1000;
      // Not every press is good enough for every browser. Then the next one is.
      context.resume().catch(() => {});
    },
    turn(isOn) {
      loud.gain.setTargetAtTime(isOn ? LOUD : 0, context.currentTime, TURNS);
    },
  };
}
