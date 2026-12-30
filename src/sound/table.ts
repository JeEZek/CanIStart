import type { NoiseName } from '../shared/noise.ts';
import type { Drawn } from './drawn/index.ts';

interface Tuning {
  /** 1 is as loud as it was drawn or recorded. */
  readonly loud: number;
  /** 1 is as high as it was made, 2 is an octave higher. */
  readonly pitch: number;
  /** So much of it one hears once more as the soft echo of an evening outside. */
  readonly echo: number;
}

/** What one hears: a drawing, or one of the recordings of these kinds. */
export type Sound = Tuning & ({ readonly drawn: Drawn } | { readonly recorded: readonly string[] });

/** As it sounds when the robot builds. */
const built = (name: Drawn): Sound => ({ drawn: name, loud: 1, pitch: 1, echo: 1 });
/** The same noise somewhere else, softer and nearer. */
const like = (name: Drawn, loud: number, pitch = 1): Sound => ({
  drawn: name,
  loud,
  pitch,
  echo: 0.5,
});

/** Recordings bring their own room, a long echo would make them ring. */
const played = (kind: string, loud = 1, pitch = 1, echo = 0.1): Sound => ({
  recorded: [kind],
  loud,
  pitch,
  echo,
});
const step = (ground: string): Sound => played(`step-${ground}`, 1, 1, 0.15);
const leather = (loud: number): Sound => ({ ...played('', loud), recorded: ['grip', 'belt'] });

/** How everything sounds. What he does and what things do is recorded, the program of the robot is drawn. */
export const SOUNDS: Readonly<Record<NoiseName, Sound>> = {
  press: like('click', 0.36),
  'step-grass': step('grass'),
  'step-path': step('path'),
  'step-stone': step('stone'),
  'step-wood': step('wood'),
  'step-water': step('water'),
  jump: played('boots'),
  land: played('pat'),
  climb: leather(0.8),
  heave: played('cloth', 0.8),
  slide: played('cloth', 0.7),
  bump: played('pat'),

  take: played('grip'),
  stretch: played('squeeze', 0.93, 1, 0),
  'let-go': leather(0.7),
  'comes-off': played('pop'),
  repaired: like('colour', 0.6),
  tick: like('click', 0.6),
  note: like('slap', 0.55, 1.05),
  'map-up': played('map-up'),
  'map-away': played('map-away'),
  'cv-open': played('paper'),
  'cv-close': played('paper', 0.7),

  click: built('click'),
  line: built('line'),
  unroll: built('unroll'),
  lake: built('lake'),
  sky: built('sky'),
  tree: built('tree'),
  house: built('house'),
  thing: built('thing'),
  ding: built('ding'),
  colour: built('colour'),
  slap: built('slap'),
  'flies-off': built('flies-off'),
  carried: built('carried'),
  bottom: built('bottom'),
  card: built('card'),
  stamp: built('stamp'),
  plane: built('plane'),
  spring: played('spring'),
  'robot-lands': built('robot-lands'),
  'robot-rises': built('robot-rises'),
  'robot-sinks': built('robot-sinks'),

  'car-nudge': played('pat'),
  'car-stumble': played('plank'),
  'car-crack': played('tap'),
  'car-horn': played('horn'),
  'car-putt': played('tap', 0.35, 0.7),
  'car-leap': played('spring'),
  'car-land': played('thud', 0.8),

  'stairs-push': played('creak', 0.8),
  'stairs-loose': played('latch'),
  'stairs-wheel': played('tap', 0.6, 0.8),
  'stairs-bump': played('plank'),
  'stairs-stop': played('log'),
  'stairs-fly': played('blanket', 0.8, 1.2),
  'stairs-sit': played('blanket'),
  'stairs-door': played('door'),

  'alarm-swing': played('cloth', 0.8),
  'alarm-slip': played('knock'),
  'alarm-pop': played('pop', 0.95),
  'alarm-bell': played('bell'),
  'alarm-sock': played('towel', 0.8),
  'alarm-bed': played('blanket'),
  'alarm-fall': played('thud', 0.7),
  'alarm-step': played('carpet'),
  'alarm-squirt': played('splash', 0.7),
  'alarm-water': played('stream'),

  'professor-knock': played('knock'),
  'professor-tip': played('creak'),
  'professor-fall': played('blanket', 0.8),
  'professor-burst': played('tear'),
  'professor-slam': played('log', 1.3),
  'professor-paper': played('paper'),
  'professor-land': played('thud'),

  'pizza-snap': played('pop', 0.76, 1.15),
  'pizza-rattle': played('tap'),
  'pizza-bin': played('bag'),

  'facade-fold': played('book'),
  'facade-bump': played('book', 0.7, 0.9),
  'facade-rain': played('rain'),

  'salmon-throw': played('cloth', 0.6),
  'salmon-plunge': played('plunge', 1.3, 1, 0.15),
};
