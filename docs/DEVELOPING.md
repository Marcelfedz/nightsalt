# How Nightsalt is made

Read this before changing anything. The story is in [STORY.md](STORY.md).

## The parts

| Folder | What it is |
|---|---|
| `src/sim` | The whole game without pictures: level, bodies and rays, guards, guns, mission, bot. Runs in Node. Everything that happens comes out as events. |
| `src/render` | Draws it. `world.ts` dresses the level, `town.ts` roofs and quay, `coast.ts` island, sea and grass, `gun.ts` hands and guns, `soldiers.ts` guards, `mara.ts` the title and the landing, `fall.ts` dying, `volume.ts` light in the air and the final picture, `patch.ts` additions to three's material. |
| `src/audio.ts`, `src/ui.ts`, `src/main.ts` | Sound, screens, and the loop that joins everything. |

A mission is two files of data: `src/sim/level2.ts` (the place) and `src/sim/story2.ts` (what happens and what is said), written with the vocabulary of `build.ts` and `script.ts`. `map.ts` and `mission.ts` hand out the ones being played, chosen once at the start: `?mission=2` in the browser, `NIGHTSALT_MISSION=2` in Node. Mission 2 stands on the same island, `HILL` metres higher, so the renderer draws mission 1 below it.

A level is a list of upright boxes: they stop bodies and bullets, and the renderer decides what each one looks like by its `skin`. `src/sim/land.ts` is one function that says how high the island is anywhere; the ground, the sea, the rocks and the plants all read it.

## After changing

| Changed | Run |
|---|---|
| The level | `npm run bake` (ambient occlusion, half a minute plugged in, three on battery) |
| A line of dialogue | `ELEVENLABS_API_KEY=... node scripts/voices.mjs --check` |
| A model, surface or recording | `node scripts/assets.mjs` |
| Rules or guards | `npm test`, then `node tools/missions.ts casual 1 9` and `good 1 9` |

## Checking

- `node scripts/play.mjs` opens the real build in Chrome. `--screens` and `--keys` use real input, `--mission` lets the bot finish it, `--at=x:z:yaw` takes a still, `--fps`, `--levels`, `--guns`, `--death`, `--landing`. Its header lists them all.
- `node tools/perf.mjs` gives milliseconds per frame without the refresh limit, switching parts off. On battery a laptop can be three times slower: compare two versions in the same minutes, never against an old number.
- `node tools/tune-guns.mjs '[{"gun":"vesper","name":"a","aim":1,"set":{"sight":[0,-0.33,-0.3]}}]'` tries positions of a gun without rebuilding.

## Things learnt the hard way

- One shot of input per simulation step: a frame without a step must not read the keyboard, or presses get lost.
- A picture in high dynamic range turns one bad number into a black square. Keep powers of negative numbers out of shaders.
- The sky is a photograph and must not go through the film curve.
- Shadow casters are the outer faces of walls (`shadowSide`), or light slips under them.
- When a gun does not aim straight, measure the model from behind first: the submachine gun leaned three degrees.
- Guards' routes start at their real position, not at the middle of the nearest square.
- Weapons have real looks and invented names; no blood.
- `node tools/parts.mjs <mission> x:z:yaw` says what each part of a scene costs. Look at what else is using the graphics card first: another game open makes every number useless and can even crash the test tab.
- `scripts/voices.mjs` writes every recording again even if only one is new: `git checkout -- public/assets/voice` puts the old ones back.
- Rooms are filled by `fill(kind, x0, z0, x1, z1, height, guards, keep, seed)` at the end of each level. `keep` lists the places that must stay free. Bake again afterwards.
- `node tools/cost.mjs <mission> x:z:yaw [once]` gives the time of a frame, turning features off one by one. `DIST=folder` measures another build: alternate two builds, never compare with yesterday. Do not cut its output with `head`: the browser stays open and spoils the next run.
- A model marked as transparent is drawn twice; furniture is made opaque when it loads. No piece of furniture should pass 1,300 triangles, there are a hundred in view.
