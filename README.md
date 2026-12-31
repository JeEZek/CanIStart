# Can I start?

A small 3D game in your browser: a robot builds a village in ten seconds and calls it 100% complete. Eight things in it are wrong in the way machines make mistakes, and you run around and repair them by hand.

**Play it: [canistart.dev](https://canistart.dev)**, the site of Kirill Pomaskin, Software Engineer. His CV opens there with one click, with or without the game.

[![The village that the robot has built](docs/village.jpg)](https://canistart.dev)

## How to play

- Run with the arrow keys, with WASD or by holding the mouse. Space jumps, and the wheel of the mouse brings the camera nearer. On a phone the left thumb runs and the round button at the right jumps.
- Every broken thing has an orange part, and a hint beside it says what to do. Mostly you hold space, or the round button on a phone, and run away until something gives way. Only the stairs want to be pushed.
- The yellow note with the list says what to check. Tab, or a click on it, opens a map. The other yellow note, with the name, opens the CV.
- M, or the button with the loudspeaker, turns the sound off.

## Run it

You need Node 26 or newer. `npm run check` also needs Google Chrome and gzip, which every Mac and Linux has.

```sh
npm ci
npm run dev
```

`?speed` at the end of the address shows frames, draw calls and triangles. With `?tour` the game plays by itself, and then a sheet says how smooth it was on this device.

## How it is put together

TypeScript and Three.js, built with Vite. There is no game engine, no physics engine and no framework: Three.js is the only package that reaches the browser. `src/main.ts` sets up the stage, loads the models and opens the game. The rest lies in these folders:

| Folder       | What is in it                                                                        |
| ------------ | ------------------------------------------------------------------------------------ |
| `src/scenes` | the story: what happens in which order, and what the camera shows                    |
| `src/things` | the eight broken things, one folder each                                             |
| `src/world`  | everything around them: the land, the village, the forest, the robot and the visitor |
| `src/ui`     | what lies over the picture: the panel of the robot, both yellow notes, the CV, hints |
| `src/sound`  | how everything sounds that one can hear, and nothing about the game                  |
| `src/shared` | colours, signs, models and small helpers for drawing                                 |
| `src/core`   | the base: the loop, the input, running, grabbing and drawing                         |

An arrow says who may import whom. There is no way back, and no thing knows another thing.

```mermaid
flowchart TD
  scenes --> things
  scenes --> world
  scenes --> ui
  scenes --> sound
  scenes --> shared
  scenes --> core
  things --> shared
  things --> core
  world --> shared
  world --> core
  ui --> core
  sound --> shared
```

## Worth a look

- [`src/things/hand/logic.ts`](src/things/hand/logic.ts): the rules of one broken thing as plain functions. A state goes in, the next one comes out, and nothing here knows Three.js, so its tests need no browser.
- [`tests/borders.ts`](tests/borders.ts): the diagram above as a test. It reads the imports of every file and fails when one goes the wrong way, also when rules reach Three.js by a detour.
- [`src/core/pace.ts`](src/core/pace.ts): makes the picture simpler when it comes too late, but only if the graphics card is the reason. Some browsers show 30 pictures a second to save the battery, and there a simpler one would help nobody.
- [`tests/player.ts`](tests/player.ts): the visitor of the browser test, who repairs three things. No path is recorded: he plays the same rules in his head, so he still finds his way when the map has changed.
- [`src/shared/seeThrough.ts`](src/shared/seeThrough.ts): how you see the visitor behind a tree. Around him some samples of each pixel are left out, so nothing has to be sorted and nothing is drawn a second time.

## How it is checked

`npm run check` has to be green before every merge. On GitHub the same command is started by hand, on a clean machine. It checks:

| What    | How                                                                                                       |
| ------- | --------------------------------------------------------------------------------------------------------- |
| Types   | TypeScript in strict mode                                                                                 |
| Style   | Biome, and `any` is an error                                                                              |
| Tests   | the rules of every broken thing, the borders between the folders, no file longer than 200 lines           |
| Size    | the built site, packed with gzip: at most 150 KB until the first picture, 1.5 MB until the game starts    |
| Browser | Chrome plays the built site from the first question to the CV, on a computer screen and on a phone screen |
| Speed   | while it plays: at most 100 draw calls and 300,000 triangles in one frame, shadows included               |

The pictures of the other worlds and the sounds come later, nobody waits for them. They have limits of their own, 900 KB and 400 KB.

## Where the decisions are

- [docs/architecture.md](docs/architecture.md): how the code is organised, and what is left out on purpose
- [docs/decisions](docs/decisions): what was chosen and why, one page for each decision
- [CONTRIBUTING.md](CONTRIBUTING.md): branches, commits, checks and limits

## Licence

The code is under the [MIT licence](LICENSE): use it as you like, and keep the name in it. My name and my CV are not part of that. The recordings of the sounds are in the public domain, and [this list](src/sound/recordings/SOURCES.md) says where each of them comes from.
