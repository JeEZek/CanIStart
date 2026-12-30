# Can I start?

A small 3D world in your browser. A robot built it in ten seconds and is very proud of it.

From far away it looks perfect. Now come closer and count the fingers.

> Work in progress. The game works from the first question to the end, with eight broken things. The sound is still missing.

## Play

Hold the mouse, use the arrow keys or WASD to run, and press space to jump. The wheel of the mouse brings the camera nearer or farther. On a phone the left thumb runs, and the round button at the right jumps. M or the button with the loudspeaker turns the sound off.

Whatever is orange wants to be pulled. Hold space beside it, or the round button on a phone, or press on it with the mouse or a finger, and run away until something gives way. Only the stairs want to be pushed, there it is enough to hold on.

## Run it

You need Node 26 or newer. `npm run check` also needs Google Chrome.

```
npm install
npm run dev
```

| Command         | What it does                                                         |
| --------------- | -------------------------------------------------------------------- |
| `npm run dev`   | shows the site while you work on it                                  |
| `npm run phone` | the same, and phones on your Wi-Fi can open it too                   |
| `npm run check` | types, style, tests, build and size, everything a change has to pass |

Add `?speed` to the address to see how fast the site runs on your device.

Add `?tour` and the game plays by itself for about a minute and a half. Then a sheet says how smooth it was on this device. Escape stops the tour.

## How it is made

- [Architecture](docs/architecture.md): how the code is organised
- [How we work](CONTRIBUTING.md): branches, commits, checks and limits
- [Decisions](docs/decisions): what was chosen and why
