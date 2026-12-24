# Capsule Moon

An original anime action RPG with a capsule machine at its heart. It runs in the browser. Nineteen floors up there is a night market, and above it hangs a moon shaped like a toy capsule. It has been stuck for eleven days. You have the crank key.

![Gliding over the relit rooftops](docs/roofs.jpg)

![A fight on the laundry roof](docs/fight.jpg)

## What's in it

- **A rooftop district in full 3D.** Eight roofs joined by plank bridges, cables and updrafts. Run, sprint, double jump and glide between them. Every dark roof is grey until you clear it and relight its lantern, then the colour sweeps back in.
- **Real-time fights.** Three keepers in the field, swapped mid-combo. Dodge at the last moment to slow time, crack shells, mix flavours, and finish with an ultimate. Two bosses.
- **Ten keepers in 3D and 2D.** Built in code: skinned, cel-shaded bodies with springy hair for the roofs, and layered puppets that blink, breathe and look at your cursor for the menus and story. Each has their own weapon, combo, skill and ultimate.
- **24 lost sounds** hidden around the roofs, and keepers at their stalls to talk to.
- **Menus inside the world.** They are camera moves through the same night market, with bloom, wet-floor reflections, a shader-painted sky and a city of lit windows.
- **A machine you crank by hand.** Drag the dial round, watch what colour the dome glows, and open what drops. Rates and pity are shown in the game. There are no real-money purchases.
- **Turn-based story shifts.** Timed hits, shells to crack, ten flavour mixes, and ultimates you can fire out of turn.
- **A story.** Two chapters, twelve shifts, two bosses, twenty bond episodes and an endless queue.
- **Music and sound made in code.** Five tracks and every effect are synthesised with Web Audio.

Every character, enemy, building and item is made by the code in `src/art`, `src/stage` and `src/action`. The only image files here are the README screenshots and the icon.

## Run it

```bash
npm install
npm run dev
```

Needs Node 20.19 or newer. `npm run build` type-checks and writes the site to `dist/`.

## Put it on Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New > Project** and import the repository.
3. Press **Deploy**. `vercel.json` already has the settings, and there are no environment variables.

Every push to `main` then redeploys the site.

## Controls

Out on the roofs:

| Action | Keyboard and mouse | Touch | Gamepad |
| --- | --- | --- | --- |
| Run, look | WASD, mouse or arrow keys | Left thumb, right thumb | Sticks |
| Attack | Left click or J | Big button | X |
| Dodge, hold to sprint | Right click or Shift | Double arrow | B |
| Jump, hop, umbrella | Space, up to three times | Up arrow | A |
| Skill, ultimate | E, Q | Flavour button, capsule | Y, RT |
| Swap keepers | 1, 2, 3 | Tap a face | D-pad |
| Talk, use, ride | F | Yellow prompt | RB |
| Lock on, map, pause | R, M, Esc | Eye, top buttons | Right stick, View, Menu |

If the page can't capture the mouse, hold a mouse button and drag to look.

In story shifts:

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Aim at a foe | Tap it | Left and right arrows |
| Basic move, skill | Tap the card | Q, E |
| Catch the timing ring | Tap anywhere | Space |
| Ultimate | Tap a glowing teammate | 1 to 4 |
| Pause, go back | Button | Esc |

## Where things live

```
src/art      SVG drawing toolkit, faces, hair, the cast, chibis, foes, charms
src/stage    Three.js world, camera, puppet rig, battle playback, summon cinematic
src/action   The roofs: 3D cast, animation, level, enemies, combat, camera, input
src/game     Rules with no rendering: keepers, stages, story, battle engine, save
src/audio    Step sequencer and sound effects
src/ui       React screens
tools        Balance and campaign simulators, art sheet and browser play scripts
```

Some easy things to change:

- **Add a keeper:** draw them in `src/art/cast.ts`, then add their stats and lines in `src/game/keepers.ts` and two episodes in `src/game/story.ts`. Their 3D look goes in `src/action/cast3d.ts`, their weapon in `props.ts` and their moves in `kits.ts`.
- **Change the odds:** `RATES` and `PITY5` in `src/game/store.ts`. Update the text in `src/ui/Summon.tsx` to match.
- **Check difficulty after a change:** `npx esbuild tools/progress.ts --bundle --platform=node --format=esm --outfile=/tmp/p.mjs && node /tmp/p.mjs`

- **Test the roofs after a change:** with `npm run dev` running, `URL=http://localhost:5173/?still node tools/play.mjs tools/roofs.mjs 640x360` has a bot clear every roof and reports how hard it was. `tools/tour.mjs` plays the whole thing from a new save. Both need `playwright-core` and Chrome (set `CHROME` to its path).

Progress is saved in the browser's local storage. Settings has a save code for moving to another device.

## Licence

Code and art are under the [MIT licence](LICENSE). The fonts, Dela Gothic One and Zen Maru Gothic, are under the SIL Open Font License.
