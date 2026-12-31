# Architecture

This page describes the code as it is. If the two disagree, one of them is a bug.
What is only planned stands under [Not built yet](#not-built-yet).

## The site in short

The site is one small game on one page: a start, a world full of broken things, an end.
The CV is plain text in a dialog in `index.html`. It opens at once and does not need the game.

Four rules keep the code simple:

1. **One broken thing, one folder.** Its rules, its movement and its signs live there.
2. **Rules do not know about pictures.** What happens is decided in plain TypeScript, Three.js only shows it.
3. **Imports go one way**, from the top of the picture below to the bottom. Never back.
4. **One loop.** Nothing else moves the game forward.

```mermaid
flowchart TD
  main --> scenes
  main --> world
  main --> ui
  main --> core
  scenes --> things
  scenes --> world
  scenes --> ui
  scenes --> sound
  scenes --> shared
  scenes --> core
  things --> shared
  world --> shared
  sound --> shared
  things --> core
  world --> core
  ui --> core
```

## Folders

```
src/
  main.ts          creates the stage, loads the models and opens the game
  page.css         how the page looks. Every larger part of it has a file of its own, for example loading.css
  scenes/          what happens in which order
    game.ts        puts everything together, one step and one picture
    build.ts       puts everything on the stage that one ever sees
    story.ts       the chapters, from the question to the 99 other worlds
    beginning.ts   everything until the visitor may run
    opening.ts     how the camera flies up over the place and down to the visitor
    arrow.ts       the program of the robot and its arrow, with pixels.ts, which finds a point of the world on the page
    checks.ts      when the note of Kirill falls on the last words of the robot
    director.ts    what the camera shows in every chapter
    along.ts       how the camera goes along with the visitor
    places.ts      where every thing stands, in the order of the list on the note
    extras.ts      where the small jokes stand
    placing.ts     puts things and jokes down and tells them where the visitor is, with spot.ts, which calculates from one world to the other
    thrift.ts      leaves out shadows that are far away
    talk.ts        what stands over the picture: the panel, the yellow note and the map
    words.ts       what the panel says, with texts.ts
    sketch.ts      what Kirill has drawn on his map, taken from the real world
    search.ts      notices that somebody finds nothing
    moving.ts      who moves the visitor: he himself, a thing or the story
    arriving.ts    how he falls into the new world
    astray.ts      notices that somebody has left the world, and throws him back
    grabbing.ts    what the visitor holds in his hands
    handle.ts      where that is in the picture, and the hint beside it
    controls.ts    everything somebody plays with: keys, mouse and fingers
    learning.ts    notices that somebody knows how to play
    host.ts        where the robot is in every chapter
    record.ts      how long he has searched, and how fast he was before
    heard/         what one hears of the game: his feet, his hands, the building, the end
    finale/        the end: the joy of the neighbours, the camera above, the arrow that copies the world, the last note
    guide.ts       what somebody can do who plays instead of the person
    tour/          plays by itself and measures how smooth it is, only loaded with ?tour
  things/          broken things, one folder each
    contract.ts    what every thing must be able to do
    hand/ car/ pizza/ salmon/ professor/ stairs/ alarm/ facade/
  world/           everything around the broken things
    map.ts         the plan: where the square, the houses and the lake are, how high the ground is, where the walls stand
    roads.ts       all roads and how far a point is from them, with square.ts
    village.ts     where the lamps and the benches stand
    roofs.ts       where one can stand on the houses, and where one slides down
    views.ts       what the camera shows to somebody on a road
    forest.ts      plants the trees, with wood.ts, which says where the forest is thick
    scenery.ts     shows the village and the forest, with buildings/ and trees/
    meadow/        the ground with its roads, the grass, the water and what lies between the blades
    set/           the borders: the white floor, the painted sky, the wood behind it
    worlds/        the 99 other worlds and their pictures
    party/         the neighbours who clap, and the card that he gets
    tower.ts       the boxes on which the robot stands in the end
    plane.ts       the last note, a paper plane that unfolds, with origami.ts
    film.ts        light for pictures that are finished already
    extras/        the small jokes
    visitor.ts     the visitor, visitor/ moves him
    robot.ts       the robot, robot/ moves him
    models/        the files out of Blender, assets.ts loads them
    camera.ts      where the camera stands and how it gets there
    daylight.ts    the evening sun and its shadows, with evening.ts
    building/      how the robot builds all this with his arrow
    fall.ts        how the whole forest falls over
    dice.ts        chance that is the same every time
  ui/              the box that is shaded while the world is loading, the dark panel of the robot, his program with its arrow, the yellow note with its list, the hint beside an orange part, on a computer the keys one plays with, the stick and the round button for two thumbs on a phone, the arrow key that is right while somebody swings, the arrow at the edge of the screen, the door to the CV, the button of the sound, the speedometer, the sheet with the numbers of the tour
    map/           the map that somebody holds in front of the camera
  sound/           plays noises and knows nothing about the game
    table.ts       how everything sounds that one can hear
    index.ts       plays it, with choice.ts, distance.ts and player.ts
    takes.ts       draws noises or loads recordings, bank.ts keeps them
    output.ts      the way to the loudspeaker, with the echo of an evening outside
    drawn/         noises that are drawn in code
    recordings/    all others, SOURCES.md says where they come from
  core/            the base: time, picture, input and movement
    stage.ts       the loop, with steps.ts
    painter.ts     draws the picture, with lens.ts, angle.ts and pixels.ts
    pace.ts        how simple the picture has to be, with rehearsal.ts and card.ts, which measure it
    input.ts       keys, mouse and fingers, with wheel.ts and stick.ts
    walk.ts        running, jumping and sliding down, with solid.ts, which knows what stands in the way
    climb.ts       pulling himself up over an edge
    act.ts         what the visitor does when he does not simply run
    grab.ts        grabbing and pulling
    curves.ts      soft curves
  shared/          colours, boxes, models, signs and notes, small helpers for drawing
public/            the icon and the picture for links
scripts/           small helpers for the checks
tests/             the borders between the folders, the rules for the code, the whole site in a real browser
```

`scenes` knows the story, `world` does not: it is told what to show. `things` know nothing about each other, `core` knows nothing about worlds and robots, and `sound` only knows names of noises.

## The world is a stage set

The robot builds in the empty scene in which he has waited, and what he builds stays in it: a square piece of land on an endless white floor. Its front is cut off, and on the other three sides the sky is painted on walls. From inside it looks like a real forest. At the end the camera rises, and one sees that it is a box among 99 others.

`world/map.ts` is the plan: where the visitor starts, where the square and the lake lie, how high the ground is. Everything else asks it. The painted walls are ground that is too high to climb, so `core/walk.ts` knows nothing about them. Nobody sees them until the robot pulls them up. The wood behind them only shows itself when the camera can see past the edge of the world.

The front is open, so everybody may jump down to the white floor and look at the world from outside. After some steps the robot comes after him with the question of the beginning, “Can I start here too?”, and throws him back to the road.

The visitor starts at the front, because the camera always looks to the back.

## How the world is built

After the yes the robot opens a 3D program, and its arrow makes the world in ten seconds. The world is there from the start, one only does not see it yet: `world/building/clock.ts` counts the seconds since the yes, and everything shows as much of itself as there should be at this moment. The same clock runs on the graphics card, so the land costs no more than later. `SPANS` says when every layer comes: the frame, the ground, the roads, the lake, the trees, the houses, the signs, the sky, and at last the colour.

`world/building/arrow.ts` has the way of the arrow through all layers. Trees, houses, things and jokes ask it when it `reaches` their place, and `motion.ts` lets them come in that moment. Until the colour comes everything is grey clay. `clay.ts` does that for all materials on the stage, and `keepsColour` marks the few that look after themselves, like those of the robot and the visitor.

The program is HTML over the picture, `ui/editor.ts` and `ui/cursor.ts`, and nobody can press anything in it. A screen reader does not hear of it, the panel says what one has to know. `scenes/arrow.ts` moves its arrow: it asks where a point of the world is on the page. At the end the arrow brings the visitor too, and the note of Kirill falls on the words that there are no mistakes.

Whoever holds a key to run sees all this three times as fast.

## The village

A road leads the visitor from the start to a free square with houses around it. One broken thing stands beside this road and two at the square, and a road leads to every other one. `world/roads.ts` has all roads in one table.

The camera never turns and never hurries ahead of the visitor. It stands behind him, not very high, and he is a little below the middle of the picture (`standBehind` in `world/camera.ts`). On an upright phone it stands higher and farther away, and has a calmer lens. Before a painted wall it gets slower and slower, and it stands when he is there. The wheel brings it nearer or farther. So he sees some of the road he has come from, and ahead of him everything up to the painted sky. But of everything that stands on the land one only sees the front. That decides where something may stand:

- The goal of a road lies ahead of the visitor, and he sees it after the first bend. He never sees more than two broken things at the same time.
- Nothing high stands south of a place where many people run, because the camera would look through it. So the houses stand around the back of the square.
- `world/views.ts` goes along all roads and marks what the camera shows there. No tree grows where it would hide a sign, and only few grow between the camera and the visitor himself. Nobody has to think of a tree when he moves a thing.
- `world/wood.ts` says how thick the forest is: a ring at the walls, a real forest in the north west, an open wood at the front, and small groups in the meadows.

Some of this is written down as tests, in `scenes/places.test.ts` and `world/roads.test.ts`. Whoever moves something changes its place and runs them. If a road ends there, he moves its end too, and he tells the arrow of the robot the new place of a broken thing, in `world/building/arrow.ts`. The place of the car stands in three files: in `scenes/places.ts`, in `world/roads.ts`, where two roads end at its ring, and in `world/map.ts`, which makes the ground under it flat. The tests do not always notice when one of them is forgotten.

## The map of Kirill

The yellow note in the corner is only a list. Tab, or a click on the note, holds a large paper map in front of the camera, and whoever holds Tab only looks as long as he holds it. The map is a part of the page, so it costs no draw call.

`scenes/sketch.ts` takes everything on it from the real world, so whoever moves something does not have to think of the map. `ui/map/index.ts` is its only door. `village.ts` draws the village once, with crayons as an SVG, and `drawing.ts` lays over it what changes: a sticker for every broken thing, and the visitor. With the repair a sticker leaps, gets its colours and its tick, and after that it lives on the map as it does in the world. That is drawn anew in every picture, but only while one sees the map. The names never change, so they are written once too. Of the trees only those are on the paper that hide nothing.

A screen reader does not hear of the map, the list says the same in words. On a phone the list is folded, so there the title of the note says what is still to do. Whoever asked the system for less motion gets the map at once, and nothing hops or drives around on it.

## The end

After the last repair the neighbours come running and clap, and he gets a card with his time. Whoever leaves the rest to Kirill gets neither of them, and nobody tells him a time. Then the story goes on by itself: `copies`, `returns`, `boasts`. The visitor stays where he is, and a thing that still moves goes on with it, because nobody sees them from above. Only whoever has run out of the world is back on the road when the camera comes down, or he would miss the last question.

- `scenes/finale/crane.ts` lifts the camera until one sees 100 worlds, and brings it down again. Meanwhile it has a wider lens, and the keys of the visitor do not count until it is with him again.
- `scenes/finale/program.ts` shows the program of the robot. Its arrow chooses our world and copies it.
- `world/worlds/copied.ts` says when and where every copy comes, in plain numbers. The arrow and the copies ask it, so they are always at the same place.
- `scenes/finale/index.ts` shows the worlds, the tower of the robot and the last note, which flies in and lies down exactly where the CV opens.

The 99 others are flat cards with pictures of worlds, and all of them together are one draw call. The pictures come out of our own Blender scripts. All of them are taken by a camera that stands nearly where ours stands in the end, and `world/worlds/pictures/list.ts` says from where. They are loaded one second after the visitor may run, and `atlas.ts` lays them side by side into one. As soon as the graphics card has this large picture, the page forgets it. If they do not arrive the end goes on without them, and one only sees the white floor. A finished picture must not be developed a second time like the rest of the scene, so `world/film.ts` calculates back which light gives exactly its colours.

## One frame

1. The loop in `core/stage.ts` runs the game in fixed steps of 1/60 second, so the game behaves the same on every screen. In each step the story goes on, the visitor moves, the camera follows, and then every thing applies its rules.
2. It draws once. Every view looks at the state of its thing and shows it. `share` says how far the game is on its way to the next step, so that movement stays smooth.

A slow phone draws fewer frames, but it runs the same game.

The camera never turns, so something often stands between it and the visitor. `shared/seeThrough.ts` lets one see him through it: in a soft circle around him, samples of the pixels are left out. This needs no sorting and no second picture. A tree right before the camera goes away altogether. Every material goes through `clearUp`, except those of the ground with its grass and water, the splashes in the lake, the sky, the people of the story, the notes of Kirill, the light on the professor, the torn paper, the dust and the shadow of his photo board, the bowl of the goldfish, the dust of the stairs, the hose of the firemen with its water, everything that one only sees in the end, and most of what he can hold: the rubber fingers, the ropes of the car and of the photo board, the sock in the bell, his slice of pizza and the slices of salmon. `scenes/director.ts` says in every picture where he is.

## A broken thing

```
things/hand/      every thing has at least these five files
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

| Part         | What it says                                           |
| ------------ | ------------------------------------------------------ |
| `view`       | the picture                                            |
| `obstacles`  | what nobody can walk through                           |
| `isRepaired` | is it repaired                                         |
| `grip`       | the orange part that one can take right now            |
| `act`        | what it does with the visitor while it takes him along |
| `step`       | applies the rules once                                 |
| `draw`       | shows the state between two steps                      |
| `finish`     | goes right at once, when Kirill does it himself        |
| `floorAt`    | how high one can stand on it, for example on stairs    |
| `slopeAt`    | where this floor is steep: the way down                |
| `noises`     | what one could hear in the last step                   |

A thing stands in the middle of its own small world. `scenes/places.ts` says where that is and how it is turned. `scenes/placing.ts` puts it there and tells it in its own coordinates where the visitor is.

Every sign of the robot is solid. `shared/sign.ts` says which circles belong to its board, and a thing adds them to its `obstacles`. `scenes/signs.test.ts` finds all signs in the world by itself and runs at them from every side, so the next thing cannot forget it.

What stands in the way is made of circles, and without a height nobody gets over them. If a circle has a `top`, one can jump over it. If it is also flat (`isFlat`), one can stand on it, and from everything else one slips off. A thing may give other circles when it has changed: nobody has room on the table as long as the guests pull at the pizza, but afterwards he has. A house has a row of thin posts along its walls (`shared/posts.ts`) and a steep floor for its roof, in the village and at the front that he has pulled out to a whole house. `scenes/tops.test.ts` looks from above at everything on which one can stand and compares its height with the picture.

A thing does not announce that it is repaired. The scene asks after every step and counts. That is why there is no event bus and no global object.

Orange means: this can be grabbed. A thing only says with its `grip` where it can be held and how far it stretches. `core/grab.ts` does the rest, the same for all things: near a grip space holds instead of jumping, a press on it does the same with the mouse and the finger, and so does the round button of a phone, which presses space itself, and the farther he pulls, the slower he gets on. When the grip is gone while he holds it, it has come off, and he falls over. If it was soft (`isSoft`), he only has empty hands. The hint beside it says what to do, and a grip can bring words of its own. A grip with a `hint` of its own is not pulled: as soon as he holds it, the thing takes him along.

A thing can also take him along. As long as its `act` is there, it says in every step where he is and what he does, and gets his `wish` to steer or to let go. `scenes/moving.ts` puts him there, and `world/visitor/deeds/` has a pose for everything that he can do. When the act is over he runs on from there. While he swings to and fro, `around` says where the camera stays, and `arrow` which key is right at this moment. If the story takes him away, the thing notices that he is not where it has put him, and lets him go.

The visitor moves the same way everywhere. `core/walk.ts` knows what his feet do: they get over an edge only when they are above it, and on a steep roof he sits down and slides. `core/climb.ts` knows what his hands do: when he jumps against an edge that is too high for his feet and there is room for him above it, he catches it and pulls himself up, as long as he wants to go there. No step ever puts him on top of something. How a thing moves, for example a slice of salmon that he throws into the lake, stands in its own rules.

## A model

The jokes and the broken things come out of our own Blender scripts, one `.glb` for each. Only the hand and the bush are built in code, like the houses and the trees. All files go the same way:

1. The script builds the parts by hand from simple shapes and gives each one a name and the point around which it turns. Nothing is turned in the file.
2. The export makes one mesh with bones out of all parts, so a joke costs one draw call and one for its shadow, however many parts move. Something that is there many times, like the salmon, stays a mesh of its own. Colours with soft shadows lie in the corners of the mesh. There are no pictures.
3. A small script packs the file: positions with 16 bits, normals, colours and weights with 8 (`KHR_mesh_quantization`, the loader of Three.js reads it).
4. The file goes to `world/models/`, its name to `MODELS` in `shared/model.ts`. Then `world/assets.ts` loads it before the curtain opens, and every joke and thing gets it as `models.<name>`.
5. `model.parts([...])` gives the parts by name. `draw` turns them, and what it shows follows only from the state and the time of the game. `model.mesh(name)` gives a mesh for `repeat` or `createCrowd`.

`shared/model.ts` gives all of them one matte material. The tests read the real files, so they notice when a part is missing. The robot and the visitor come out of Blender too, but `world/models/figure.ts` makes them ready.

A few surfaces need a trick. A roughness of 0 says that something shines by itself, like the flame on the cake, and one of 0.05 is chrome: it shows the evening sky like a mirror, for example on the car. The reflections of bronze and brass are painted into the colours, because the camera never turns.

Wood, paper and cloth with words on them do not need a file. They are cut out in code, most of them by `shared/cut.ts`, so they get the same fibres and letters as every sign. Most jokes have three draw calls: one for what carries the words, one for the model, and one for the shadow of the larger of the two. If the model throws the shadow, it can hide a thin board inside of the sign. `world/extras/foliage.ts` makes leaves, stars and glitter out of one folded leaf.

The pizza is one file with its table, its bottle, three chairs and everybody who pulls at it: 50 bones, one draw call. In the file its parts lie inside each other, because parts that are close together need fewer digits. The game puts each of them to its place in every picture. Only the glue is bent in code: `things/pizza/strands.ts` keeps all threads in one mesh and writes them anew for every picture, always into the same memory.

The rope of the car is bent in code too. `things/car/rope.ts` moves a chain of points that hang through, lie on the ground and pull at each other, and `cord.ts` lays one mesh along them. The road of the car is a ring. One quarter of it is in the file, and `ring.ts` shows it four times. The rules do not care that it is bent: `road.ts` unrolls it, so they only know along the road and across it. The car itself moves, so it has no circles: its `floorAt` says that the ground is too high there for every jump, and also where the rope is at its end. As soon as its wheels are round, `drive.ts` drives it around for ever, and it leaps over whoever stands in its way.

The fire bell has a pattern on its paint, `things/alarm/stuff.ts`: it knits the blankets, gives the posts their fibres and the ground its sand. In the file a number in the place of the roughness says what a surface is made of. The pattern follows the place that a point has in the file, so it goes along with every part, however it moves.

The sock in the bell, the hose and the jet of water bend too much for bones. `things/alarm/tube.ts` lays a skin around a line of points and writes it anew for every picture, always into the same memory. The visitor holds the sock, so it has to end in his hands: he is drawn before the things, and `shared/hands.ts` says where his hands are in this picture.

What happens after the alarm has its own rules in `things/alarm/crew/`. `rescue.ts` lets one thing follow the other: the two firemen wake up, unroll the hose, open the water and put out one fire after the other. `firemen.ts` says what each of them does, and there is a pose for everything. They run like people: their feet follow the way that they have made, so they never slide. The hydrant, the hose, the water and its steam are in `water/`.

The salmon swims in a lake that it does not know, because things know nothing about the world. So `scenes/places.ts` tells it how deep the water is everywhere. All slices are one mesh, and the graphics card moves and bends each of them (`things/salmon/slices.ts`). A slice becomes a fish while a column of water hides both. For the rules a splash is only a place, a kind and an age. `drops.ts`, `foam.ts` and `column.ts` draw all splashes in one mesh each, and as long as nothing splashes they cost nothing.

The bowl of the goldfish has its own material, `world/extras/bowl.ts`. What is very smooth in the file is glass or water there, and the glass is the last part of the file. So everything in the bowl shines through, and all of it together is one draw call. The parrot on the robot is a second copy of the one in the forest, so he costs no download.

The famous professor is a photo board on a pedestal. `things/professor/haul.ts` says how the visitor and the board pull at each other as soon as the rope between them is tight. `wayDown.ts` says how the board comes down, and `guest.ts` what that does with the visitor: whoever stands under it looks out of the hole for the face, and whoever stands beside it feels the wind. The file only knows the board. Its paper face, what is left of it, the sign of the real professor and the hat of a man who admires the wrong one are one mesh with a bone for each of them, `pieces.ts`, so they cost one draw call.

The stairs take the visitor along from the moment he wants to push them until he gets up from the picnic. `things/stairs/ride.ts` says what he does, one stage after the other, and `roll.ts` how the wheels roll. For both of them the way around the corner is straight: `track.ts` unrolls the two walls, so the rules only know how far the stairs have rolled and what is beside them. They are of steel and do not bend, `lean.ts` only lets the whole of them rock a little.

## Sound

Three parts, and each of them does one thing:

1. **Something happens.** `scenes/heard/` compares every step of the game with the one before: a foot touches the ground, he takes something in his hands, the arrow puts down a house. A broken thing does the same for itself in its `noises.ts` and tells it with `noises`. A noise is only a name and a place, for example `car-horn`, and sometimes how strong it was.
2. **How it sounds** stands in `sound/table.ts`, in one line for each name. All names are in `shared/noise.ts`, and a name without a sound does not compile.
3. **It is played.** `sound/index.ts` takes one of several takes by chance, never the same one twice in a row, a little higher or lower and a little softer or louder than the last time. What is farther away from the visitor is softer and comes from its side.

A noise does not travel through the code by itself. The scene asks every thing after every step, as it asks whether it is repaired, so there is still no event bus. Most of what happens is silent on purpose: the sound is there to accompany, not to be noticed.

The program of the robot, the sign of joy and the end are drawn in code: `sound/drawn/` puts them together out of a few tones and some air. They are the same every time, so a test can listen to them. Everything that somebody touches is a recording.

Nothing plays and nothing is loaded before somebody has pressed something, and nothing at all while the sound is off. Then the recordings come one after the other in moments in which the browser has nothing to do. If one of them does not arrive, only its noise is missing, and the next press asks for it again. The button of the sound and the key M turn it off, and the browser remembers that.

A new recording needs three things: the file, cut and mixed to one channel, a line in `SOURCES.md`, and a line in the table. Files with the same name and another number are takes of the same noise.

## Speed

The [limits](../CONTRIBUTING.md#speed) are part of the design. Models and shadows cost the most, code costs little. So things share materials, parts of the world that do not move are joined into a few meshes, and no new shapes or materials are made while the game runs.

The forest is the largest part of the picture. Only trees up to 40 m from the camera are built of leaves. The camera never turns around, so all others are flat pieces with a picture of such a tree, `world/trees/album.ts` takes these pictures once at the start. A tree changes from one to the other far ahead of the visitor, and one form fades into the other, so nobody notices it. The flat pieces also throw all shadows of the forest. `simplify` makes the trees flat much sooner, for slow computers. How bright a leaf is, its corners know, the pixels only ask for the shadow.

The size of the picture has a limit, a smaller one for phones. A weak device also gets a simpler picture. `core/rehearsal.ts` draws the finished world before the curtain opens and measures how long the graphics card needs, and `core/pace.ts` chooses one of six looks. First it takes away leaves and blades, then pixels, then the lens that makes far things soft. While somebody plays, it goes on measuring. It takes a simpler look only when pictures come too late and the graphics card is busy nearly all the time, and it tries to go back when there is time again.

Until the curtain opens the page is white, and a pencil shades a long box in its middle. The box stands in `index.html`, so it is there before any code, and `ui/loading.ts` says how far the pencil is: it follows the files that have come and the shaders that are ready. While the world is put together the page cannot do anything else for a moment. So the pencil only moves in a way that the browser can go on with by itself.

Without 3D the visitor sees a sentence and the note with the name, which opens the CV.

Whoever asked the system for less motion gets cuts instead of flights of the camera. In the end nothing flies either: the copies appear where they stand, the card and the robot are simply there, and the last note is open at once.

How smooth the game really is only shows on a real device. So `?tour` lets the game play by itself, the same way on every device, and notes how long every picture takes. It is a `Guide`: the game asks him for a wish instead of the keyboard. He runs by the same rules as a person, but he pulls at nothing. `scenes/tour/result.ts` describes the numbers. `?tour=send` also sends them to `/speed`, but nothing in this repository answers there.

## Tests

| What                    | How                               | How fast     |
| ----------------------- | --------------------------------- | ------------ |
| Rules of every thing    | plain functions, no browser       | milliseconds |
| Borders between folders | a test reads the imports          | milliseconds |
| The whole site          | a real browser opens it and plays | seconds      |

The test of a file stands beside it and has the same name: `walk.ts`, `walk.test.ts`. So one sees at once whether a file has a test, and both move together. `tests/` is for what belongs to no single file: the borders, the rules for the code and the whole site in a real browser. No test gets into the built site.

The player in `tests/player.ts` does not follow a fixed path. He plays the same rules in his head, so the test survives a new map.

## Not built yet

- The CV as its own page and a picture for browsers without 3D.
- Freeing memory. The one scene stays until the page is closed, so nothing leaves the stage yet.

## Left out on purpose

No React, no entity component system, no physics engine, no folders "for later". Each of them solves a problem this site does not have. If one appears, it gets a [decision](decisions) first.
