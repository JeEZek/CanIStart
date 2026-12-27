# Architecture

This page describes the code as it is. If the two disagree, one of them is a bug.
What is only planned stands under [Not built yet](#not-built-yet).

## The site in short

The site is one small game on one page: a start, a world full of broken things, an end.
The CV is a plain HTML dialog in `index.html`. It opens at once and does not need the game.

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
  main.ts          creates the stage and opens the game
  scenes/          what happens in which order
    game.ts        puts everything together, one step and one picture
    story.ts       the chapters, from the question to the 99 other worlds
    director.ts    what the camera shows in every chapter
    places.ts      where every thing stands, in the order of the list on the note
    extras.ts      where the small jokes stand
    placing.ts     puts things and jokes down and hides what nobody can see
    words.ts       what the panel says, with texts.ts
    search.ts      notices that somebody finds nothing
    astray.ts      notices that somebody has left the world, and throws him back
    grabbing.ts    what the visitor holds in his hands
    handle.ts      where that is in the picture, and the hint beside it
    learning.ts    notices that somebody knows how to run and jump
    host.ts        where the robot is in every chapter
    guide.ts       what somebody can do who plays instead of the person
    tour/          plays by itself and measures how smooth it is, only loaded with ?tour
  things/          broken things, one folder each
    contract.ts    what every thing must be able to do
    hand/ car/ pizza/ salmon/ professor/ stairs/ alarm/ facade/
  world/           village, roads, forest, light, camera, visitor, robot
    map.ts         the plan: where things are, how high the ground is, where the walls stand
    roads.ts       all roads and how far a point is from them, with square.ts and village.ts
    views.ts       what the camera shows to somebody on a road
    forest.ts      plants the trees, with wood.ts, which says where the forest is thick
    set/           the borders: the white floor, the painted sky, the wood behind it, the 99 other boxes
    extras/        the small jokes
  ui/              the dark panel of the robot, the yellow note with its list and its map, the arrow at the edge of the screen, the door to the CV, the speedometer, the sheet with the numbers of the tour
  core/            loop, input, walking and jumping, grabbing and pulling, soft curves
  shared/          colours, boxes, models, signs and notes, small helpers for drawing
public/            the icon
scripts/           small helpers for the checks
tests/             borders between folders, the whole site in a real browser
```

`core` knows nothing about worlds and robots. `things` know nothing about each other.

## The world is a stage set

The robot builds in the empty scene in which he has waited, and what he builds stays in it: a square piece of land on an endless white floor. Its front is cut off, and on the other three sides the sky is painted on walls. From inside it looks like a real forest. At the end the camera rises, and one sees that it is a box among 99 others.

`world/map.ts` is the plan: where the visitor starts, where the square and the lake lie, how high the ground is. Everything else asks it. The painted walls are ground that is too high to climb, so `core/walk.ts` knows nothing about them. In the beginning they are white in front of white, and nobody sees them until the sky is painted. The wood behind them only shows itself to somebody who is outside.

The front is open, so everybody may jump down to the white floor and look at the world from outside. After some steps the robot comes after him with the question of the beginning, “Can I start here too?”, and throws him back to the road. At the end 99 more worlds stand there, all around ours.

The visitor starts at the front, because the camera always looks to the back. The wave of the building begins at the robot.

## The village

A road leads the visitor from the start to a free square with houses around it, and from the square one road leads to every broken thing. `world/roads.ts` has all of them in one table.

The camera never turns. It stands high behind the visitor, who is always in the middle of the picture, and looks down on him (`lookDownOn` in `world/camera.ts`). So he sees the road he has come from as well as the one ahead. But of everything that stands on the land one only sees the front. That decides where something may stand:

- The goal of a road lies ahead of the visitor, and he sees it after the first bend. He never sees more than two broken things at the same time.
- Nothing high stands south of a place where many people run, because the camera would look through it. So the houses stand around the back of the square.
- `world/views.ts` goes along all roads and marks what the camera shows there. No tree grows where it would hide a sign, and only few grow between the camera and the visitor himself. Nobody has to think of a tree when he moves a thing.
- `world/wood.ts` says how thick the forest is: a ring at the walls, a real forest in the north west, an open wood at the front, and small groups in the meadows.

Some of this is written down as tests, in `scenes/places.test.ts` and `world/roads.test.ts`. Whoever moves something only has to change one number and to run them.

## One frame

1. The loop in `core/stage.ts` runs the game in fixed steps of 1/60 second, so the game behaves the same on every screen. In each step the story goes on, the visitor moves, the camera follows, and then every thing applies its rules.
2. It draws once. Every view looks at the state of its thing and shows it. `share` says how far the game is on its way to the next step, so that movement stays smooth.

A slow phone draws fewer frames, but it runs the same game.

The camera never turns, so something often stands between it and the visitor. `shared/seeThrough.ts` lets one see him through it: in a soft circle around him, samples of the pixels are left out. This needs no sorting and no second picture. Every material goes through `clearUp`, except those of the ground, the grass, the people of the story, the sky, the notes of Kirill, and what he holds in his hands: the rubber fingers, the rope of the bell, the slices of pizza and of salmon. `scenes/director.ts` says in every picture where he is.

## A broken thing

```
things/hand/
  index.ts        the only door to the outside
  logic.ts        the rules, no Three.js here
  logic.test.ts   broken, being repaired, repaired
  view.ts         the model and its movement
  texts.ts        the sign and the note
```

The rules are ordinary functions. They take a state and return the next one:

```ts
export const isRepaired = (hand: Hand): boolean => hand.fingers.every(({ flight }) => flight);

/** One step of the hand. If he holds a finger, it is always the chosen one. */
export function step(hand: Hand, visitor: Walker, isHeld: boolean): Hand;
```

`index.ts` keeps the state and fulfils the contract:

| Part         | What it says                                        |
| ------------ | --------------------------------------------------- |
| `view`       | the picture                                         |
| `obstacles`  | what nobody can walk through                        |
| `isRepaired` | is it repaired                                      |
| `grip`       | the orange part that one can take right now         |
| `step`       | applies the rules once                              |
| `draw`       | shows the state between two steps                   |
| `finish`     | goes right at once, when Kirill does it himself     |
| `floorAt`    | how high one can stand on it, for example on stairs |

A thing stands in the middle of its own small world. `scenes/places.ts` knows where that is in the world, how it is turned and how the ground leans there, and tells the thing in its own coordinates where the visitor is.

A thing does not announce that it is repaired. The scene asks before every step and counts. That is why there is no event bus and no global object.

Orange means: this can be grabbed. A thing only says with its `grip` where it can be held and how far it stretches. `core/grab.ts` does the rest, the same for all things: near a grip space holds instead of jumping, a press on it does the same with the mouse and the finger, and the farther he pulls, the slower he gets on. When the grip is gone while he holds it, it has come off, and he falls over.

The visitor runs and jumps the same way everywhere, `core/walk.ts` does it. How a thing moves, for example a sheep that hops away, stands in its own rules.

## A model

The animals of the lake come out of our own Blender scripts, one `.glb` for each joke or thing. All of them go the same way:

1. The script builds the parts by hand from simple shapes and gives each one a name and the point around which it turns. Nothing is turned in the file.
2. The export makes one mesh with bones out of all parts, so a joke costs one draw call and one for its shadow, however many parts move. Something that is there many times, like the salmon, stays a mesh of its own. Colours with soft shadows lie in the corners of the mesh. There are no pictures.
3. A small script packs the file: positions with 16 bits, everything else with 8 (`KHR_mesh_quantization`, the loader of Three.js reads it).
4. The file goes to `world/models/`, its name to `MODELS` in `shared/model.ts`. Then `world/assets.ts` loads it before the curtain opens, and every joke and thing gets it as `models.<name>`.
5. `model.parts([...])` gives the parts by name. `draw` turns them, and what it shows follows only from the state and the time of the game. `model.mesh(name)` gives a mesh for `repeat` or `createCrowd`.

`shared/model.ts` gives all of them one matte material. The tests read the real files, so they notice when a part is missing.

A few surfaces need a trick. A roughness of 0 says that something shines by itself, like the flame on the cake, and one of 0.05 is chrome: it shows the evening sky like a mirror, for example on the car. The reflections of bronze and brass are painted into the colours, because the camera never turns.

Wood, paper and cloth with words on them do not need a file. `shared/cut.ts` cuts them out in code, so they get the same fibres and letters as every sign. A joke has three draw calls: one for what carries the words, one for its model, and one for the shadow of the larger of the two. If the model throws the shadow, it hides a thin board inside of the sign. `world/extras/foliage.ts` makes leaves, stars and glitter out of one folded leaf.

The pizza is one file with its table, its bottle, three chairs and everybody who pulls at it: 50 bones, one draw call. In the file its parts lie inside each other, because parts that are close together need fewer digits. The game puts each of them to its place in every picture. Only the glue is bent in code: `things/pizza/strands.ts` keeps all threads in one mesh and writes them anew for every picture, always into the same memory.

The rope of the car is bent in code too. `things/car/rope.ts` moves a chain of points that hang through, lie on the ground and pull at each other, and `cord.ts` lays one mesh along them. The road of the car is a ring. One quarter of it is in the file, and `ring.ts` shows it four times. The rules do not care that it is bent: `road.ts` unrolls it, so they only know along the road and across it. The car itself moves, so it cannot have obstacles: its `floorAt` says that the ground is too high there for every jump, and also where the rope is at its end. As soon as its wheels are round, `drive.ts` drives it around for ever, and it leaps over whoever stands in its way.

The fire bell has a pattern on its paint, `things/alarm/stuff.ts`: it knits the sock and the blankets, gives the posts their fibres and the ground its sand. In the file a number in the place of the roughness says what a surface is made of. The pattern follows the place that a point has in the file, so it goes along with every part, however it moves. Rope and handle have such a number too, so that one never looks through them while he holds them. The rope is a chain of knots, `things/alarm/chain.ts`, and hangs on one bone of the model for each of them.

The bowl of the goldfish has its own material, `world/extras/bowl.ts`. What is very smooth in the file is glass or water there, and the glass is the last part of the file. So everything in the bowl shines through, and all of it together is one draw call. The parrot on the robot is a second copy of the one in the forest, so he costs no download.

The rails of the stairs bend without any code of their own. The file says how much every point of them goes along with a bone at their lower end, and `things/stairs/cart.ts` only puts this bone into the hands of the visitor.

## Speed

The [limits](../CONTRIBUTING.md#speed) are part of the design. Models and shadows cost the most, code costs little. So things share materials, parts of the world that do not move are joined into a few meshes, and nothing new is created in every frame.

The forest is the largest part of the picture. Only the trees around the visitor are built of leaves. The camera never turns around, so all others are flat pieces with a picture of such a tree, `world/trees/album.ts` takes these pictures once at the start. The flat pieces also throw all shadows of the forest. `setPlain` makes the trees flat much sooner, for slow computers. How bright a leaf is, its corners know, the pixels only ask for the shadow.

The size of the picture has a limit, a smaller one for phones. Without 3D the visitor sees a sentence and the button of the CV.

Whoever asked the system for less motion gets cuts instead of flights of the camera.

How smooth the game really is only shows on a real device. So `?tour` lets the game play by itself, the same way on every device, and notes how long every picture takes. It is a `Guide`: the game asks him for a wish instead of the keyboard, and everything else follows the same rules as for a person. `tour/result.ts` describes the numbers that `?tour=send` sends to `/speed`.

## Tests

| What                    | How                               | How fast     |
| ----------------------- | --------------------------------- | ------------ |
| Rules of every thing    | plain functions, no browser       | milliseconds |
| Borders between folders | a test reads the imports          | milliseconds |
| The whole site          | a real browser opens it and plays | seconds      |

The player in `tests/player.ts` does not follow a fixed path. He plays the same rules in his head, so the test survives a new map.

## Not built yet

- The CV as its own page and a picture for browsers without 3D.
- Sound, final models for the other jokes and things, a loading screen.
- Freeing memory. The one scene stays until the page is closed, so nothing leaves the stage yet.
- A simpler picture on a weak device: fewer pixels, then shadows, then details.

## Left out on purpose

No React, no entity component system, no physics engine, no folders "for later". Each of them solves a problem this site does not have. If one appears, it gets a [decision](decisions) first.
