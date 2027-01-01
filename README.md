# Nightsalt

A short first-person shooter campaign for the browser. One night, one island, and somebody on the radio asking you to put out the lights.

![Title screen over the salt pans, with the lighthouse behind](docs/title.jpg)

![The village street, with the chapel at the end](docs/village.jpg)

![The quay and its boathouse at dusk](docs/quay.jpg)

![Aiming the pistol across the salt pans](docs/fight.jpg)

![Inside the warehouse, lit by dusty lamps](docs/warehouse.jpg)

![The bag, with three of the four guns found](docs/weapons.jpg)

Four of six missions can be played from start to end: *Low Tide*, *Dead Air*, *Crane Nine* and *Blackout*. The title page lets you choose. The story of all six is in [docs/STORY.md](docs/STORY.md) (spoilers).

## Play

Double-click `Play.cmd` on Windows, or run `npm install`, `npm run build` and `npm run preview`. It needs Node.js 23.6 or newer, a mouse and a keyboard.

| Key | Action |
|---|---|
| WASD, mouse | Walk, look |
| Left button, right button | Fire, aim |
| Shift | Sprint |
| C | Crouch, or slide while sprinting |
| Space, R, E | Jump, reload, use or take a gun |
| 1 to 4, wheel | Change gun |
| Tab (hold) | See what you carry |

## How it is built

More detail in [docs/DEVELOPING.md](docs/DEVELOPING.md).

- `src/sim` is the whole game without pictures: level, movement, pistol, guards and mission. It runs in Node, so tests and bots play it.
- `src/render` draws it with Three.js. `src/audio.ts` mixes real recordings with sounds made on the spot.
- `npm test` checks the rules. `node scripts/play.mjs` opens the built game in Chrome with real input; its header lists the options.
- `npm run bake` works out the ambient occlusion again. Run it after changing the map, with `NIGHTSALT_MISSION=2`, `3` or `4` for the others.
- `node scripts/voices.mjs` records the lines of `src/sim/story1.ts` and `story2.ts` that have no voice yet. It needs `ELEVENLABS_API_KEY`.
- `node scripts/assets.mjs` rebuilds the models, textures and sounds from their sources.

Models, sounds and textures by others: [CREDITS.md](CREDITS.md).
