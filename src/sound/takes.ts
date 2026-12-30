import { DRAWINGS, type Drawn, drawTake } from './drawn/index.ts';
import { RATE } from './drawn/wave.ts';
import type { Sound } from './table.ts';

/** A take that can be played, and the second in which it begins. */
export interface Ready {
  readonly buffer: AudioBuffer;
  readonly begins: number;
}

/** One of the ways in which something can sound. */
export type Take = { readonly draw: () => Ready } | { readonly load: () => Promise<Ready> };

/** The addresses of all recordings. `pat-1.mp3` is the first one of its kind. Without `no-inline` the small ones would become a part of the code. */
export const RECORDINGS = import.meta.glob<string>('./recordings/*.mp3', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});

/** As long as it is softer than this nothing has begun. */
const SILENT = 0.004;

/** When something begins, in seconds. A packed file has a moment of silence before it, and every browser adds another one. */
export function beginOf(samples: Float32Array, rate: number): number {
  const first = samples.findIndex((sample) => Math.abs(sample) > SILENT);
  return Math.max(0, first) / rate;
}

function draw(name: Drawn, take: number): Ready {
  const wave = drawTake(name, take);
  const buffer = new AudioBuffer({ length: wave.length, sampleRate: RATE });
  buffer.copyToChannel(wave, 0);
  return { buffer, begins: 0 };
}

async function load(address: string): Promise<Ready> {
  const answer = await fetch(address, { priority: 'low' });
  if (!answer.ok) throw new Error(`${address}: ${answer.status}`);
  // It never plays anything, it only knows how to read the file.
  const reader = new OfflineAudioContext(1, 1, 44100);
  const buffer = await reader.decodeAudioData(await answer.arrayBuffer());
  return { buffer, begins: beginOf(buffer.getChannelData(0), buffer.sampleRate) };
}

const kindOf = (file: string): string => file.replace(/^.*\/(.+)-\d+\.mp3$/, '$1');

const recorded = Object.entries(RECORDINGS).map(([file, address]) => ({
  of: kindOf(file),
  load: () => load(address),
}));
const drawn = Object.entries(DRAWINGS).flatMap(([name, { takes = 1 }]) =>
  Array.from({ length: takes }, (_, take) => ({
    of: name,
    draw: () => draw(name as Drawn, take),
  })),
);

/** Everything that can be heard for this sound. Several sounds may share a take. */
export const takesOf = (sound: Sound): readonly Take[] =>
  'drawn' in sound
    ? drawn.filter(({ of }) => of === sound.drawn)
    : recorded.filter(({ of }) => sound.recorded.includes(of));
