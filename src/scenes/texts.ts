export const ASKED = '> Build me a cool game. Make no mistakes.';
export const ASKED_WHEN = 'yesterday';
/** The list of the robot. He has worked for four seconds. */
export const HAS_READ = 'Read your task';
export const READING_TOOK = '4s';
export const WAITING = 'Waiting for your answer';
export const WILL_BUILD = 'Build the game';
export const QUESTION = 'Can I start?';
export const YES = 'Yes';
export const YES_ALWAYS = 'Yes, and don’t ask again';
export const NO = 'No, just show me the CV';

/** The program in which the robot builds, and the line at its lower edge. It never opens its menu. */
export const PROGRAM = {
  title: 'untitled.game',
  rows: ['objects', 'trees', 'mistakes'],
  menu: [],
  chosen: '',
} as const;
/** What the arrow of the robot makes, one after the other. */
export const LAYERS = {
  outline: 'Frame',
  ground: 'Ground',
  roads: 'Roads',
  lake: 'Lake',
  trees: 'Trees',
  houses: 'Houses',
  things: 'Signs',
  sky: 'Sky',
};
export const ROBOT = 'Robot';
/** What the arrow holds when it brings the visitor. */
export const YOU = 'you';
export const NEW_SCENE = 'New scene …';
export const adds = (what: string) => `${what} … Checking: skipped.`;
export const RENDERS = 'Rendering … Checking: skipped.';

/** Kirill puts his note exactly on these words. */
export const NO_MISTAKES = 'No mistakes.';
export const DONE = `✔ Done! 100% complete. ${NO_MISTAKES}`;
/** Below the keys at the lower edge, and the same as a sentence for whoever listens to the page. */
export const RUNS = 'run';
export const JUMPS = 'jump';
export const HOW_TO_RUN = 'Use the arrow keys or W, A, S and D to run, and Space to jump.';
export const HOW_TO_RUN_BY_THUMBS = 'The left thumb runs, the right one jumps.';

/** What a press on the loudspeaker does. */
export const SOUND_OFF = 'Turn the sound off';
export const SOUND_ON = 'Turn the sound on';

/** Beside something orange that can be grabbed. */
export const SPACE = 'Space';
export const HOLD = 'Hold to grab';
export const RUN_AWAY = 'Now run away!';
export const PULL = 'Pull!';
/** On the round button of a phone, where there is only room for a word. */
export const JUMP = 'Jump';
export const HOLD_IT = 'Hold';
export const RUN = 'Run!';

/** The yellow note in the corner, in the order of the things. */
export const PLEASE_CHECK = 'Please check';
export const TASKS = {
  hand: 'Count the fingers',
  car: 'Drive the car once',
  salmon: 'Look at the salmon',
  pizza: 'Eat the pizza',
  professor: 'Find a real professor',
  facade: 'See the back of the house',
  stairs: 'Use the stairs',
  alarm: 'Ring the fire bell',
};
export const progress = (done: number, all: number) => `${done} of ${all}`;
export const LET_KIRILL = 'Let Kirill do the rest';
/** The quiet line on the note says what a key opens. A finger simply taps on the note. */
export const TAB = 'Tab';
export const TAP = 'Tap';
export const MAP = 'map';
/** On a phone the note stays folded, and a tap on it shows the map at once. */
export const SHOW_MAP = 'Show the map';
/** Somebody has run away from the world, and the robot comes after him. */
export const EMPTY_HERE = '● This place is empty.';
export const START_HERE = 'Can I start here too?';
export const NOT_YET = 'Not yet, I am still checking';
/** Instead of that, when everything is checked. */
export const NO_THANKS = 'No, one world is enough';
export const NEVER = 'No, and don’t ask again';
export const WAITS = '● Of course! I will wait.';
export const PROMISES = '● OK. I will never ask again.';
export const ASKS_ANYWAY = '● I know, I promised. But this place is still empty.';

export const KIRILL_HELPS = '● Kirill checks the rest. But it was done already!';

export const KIRILL = 'Kirill';

/** The card that he gets when he has checked everything himself, written by hand. */
export const CHECKED = 'Checked by you.';
export const best = (seconds: number) => `Your best: ${minutes(seconds)}`;

export const minutes = (seconds: number) =>
  seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
/** Whoever has done it all himself hears how long it took. */
export const returned = (seconds: number | null) =>
  seconds === null
    ? '● You checked one world. I made 99 more.'
    : `● You checked one world in ${minutes(seconds)}. I made 99 more in 10 seconds.`;
/** The program of the robot in the end, and the line at its lower edge. */
export const GAME = 'cool game';
export const OPENED = 'cool game … opened.';
export const SELECTED = '1 world selected.';
export const copying = (count: number) => `Copying … ${count} of 99. Checking: skipped.`;
export const COPIED = '✔ Done! 99 copies. No mistakes.';
/** On the frame around the only world that somebody has looked at. */
export const IS_CHECKED = '✔ checked';
export const COPY = 'Copy';
export const CHECK_FIRST = 'Check it first';
export const RETURN_QUESTION = 'Can you check them too?';
export const CALL_KIRILL = 'Better call Kirill';
export const LOOK_AROUND = 'Let me look around first';
export const TAKE_YOUR_TIME = '● Take your time! I will make 99 more.';
/** This stays on the page while he looks around. The very first question comes back, but now it is about Kirill. */
export const THEY_WAIT = '● 199 worlds are waiting.';
export const CAN_KIRILL = 'Can Kirill start?';
