# Architecture

This is the plan for the whole site. So far there are `core`, `world`, `shared`, `ui` and one test scene.
If the code that exists and this page disagree, one of them is a bug.

## The site in short

The site is one small game on one page: a start, an island full of broken things, an end.
The CV is a plain HTML page. It opens at once and does not need the game.

Four rules keep the code simple:

1. **One broken thing, one folder.** Everything about it lives there.
2. **Rules do not know about pictures.** What happens is decided in plain TypeScript, Three.js only shows it.
3. **Imports go one way**, from the top of the picture below to the bottom. Never back.
4. **One loop.** Nothing else moves the game forward.

```mermaid
flowchart TD
  main --> scenes
  main --> ui
  main --> core
  scenes --> things
  scenes --> world
  scenes --> ui
  scenes --> shared
  scenes --> core
  things --> shared
  world --> shared
  things --> core
  world --> core
  ui --> core
```

## Folders

```
src/
  main.ts        creates the stage and opens the first scene
  scenes/        start, island, end: what happens in which order
  things/        broken things, one folder each
    contract.ts  what every thing must be able to do
    hand/
  world/         ground, sea, light, camera, visitor, robot
  ui/            buttons and texts over the picture, the link to the CV
  core/          loop, input, movement, sound, loading, quality
  shared/        colours, materials, small helpers for drawing
cv/              the CV page, plain HTML
public/          models, sounds, pictures
blender/         sources of the models
scripts/         small helpers for the checks
tests/           borders between folders, the whole site in a real browser
```

`core` knows nothing about islands and robots. `things` know nothing about each other.

## One frame

1. The loop reads the input.
2. It runs the game in fixed steps of 1/60 second, so the game behaves the same on every screen. In each step the visitor moves first, then every thing applies its rules.
3. It draws once. Every view looks at the state of its thing and shows it.

A slow phone draws fewer frames, but it runs the same game.

## A broken thing

```
things/hand/
  index.ts        the only door to the outside
  logic.ts        the rules, no Three.js here
  logic.test.ts   broken, being repaired, repaired
  view.ts         the model, its movement, freeing its memory
  texts.ts        the sign and the note
```

The rules are ordinary functions. They take a state and return the next one:

```ts
export type Hand = { readonly extraFingers: number };

export const start: Hand = { extraFingers: 3 };

export function slap(hand: Hand): Hand {
  return { extraFingers: Math.max(0, hand.extraFingers - 1) };
}

export function isRepaired(hand: Hand): boolean {
  return hand.extraFingers === 0;
}
```

A thing does not announce that it is repaired. The island scene asks after every step and counts. That is why there is no event bus and no global object.

Pushing, carrying and jumping are the same for all things and live in `core`. A thing never writes its own movement.

## Speed

The [limits](../CONTRIBUTING.md#speed) are part of the design. Models and shadows cost the most, code costs little. So things share materials, parts of the island that do not move are joined into a few meshes, and nothing new is created in every frame.

On a weak device the picture becomes simpler by itself: fewer pixels first, then shadows, then grass and blur. Without 3D the visitor sees a picture of the island and the CV.

## Tests

| What                    | How                               | How fast     |
| ----------------------- | --------------------------------- | ------------ |
| Rules of every thing    | plain functions, no browser       | milliseconds |
| Borders between folders | a test reads the imports          | milliseconds |
| The whole site          | a real browser opens it and plays | seconds      |

## Left out on purpose

No React, no entity component system, no physics engine, no folders "for later". Each of them solves a problem this site does not have. If one appears, it gets a [decision](decisions) first.
