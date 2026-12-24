# Capsule Moon

An original anime capsule game that runs in the browser. Nineteen floors up there is a night market, and above it hangs a moon shaped like a toy capsule. It has been stuck for eleven days. You have the crank key.

![The rooftop market](docs/home.png)

## What's in it

- **One 3D rooftop.** Menus are camera moves through the same night market, with bloom, wet-floor reflections, a shader-painted sky and a city of lit windows.
- **Ten keepers.** Each is a layered 2D puppet that blinks, breathes, sways and looks at your cursor.
- **A machine you crank by hand.** Drag the dial round, watch what colour the dome glows, and open what drops. Rates and pity are shown in the game. There are no real-money purchases.
- **Turn-based battles.** Timed hits, shells to crack, ten flavour mixes, and ultimates you can fire out of turn.
- **A story.** Two chapters, twelve shifts, two bosses, twenty bond episodes and an endless queue.
- **Music and sound made in code.** Four tracks and every effect are synthesised with Web Audio.

All character, enemy and item art is drawn as SVG by the code in `src/art`. The only image files here are the README screenshot and the icon.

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
src/game     Rules with no rendering: keepers, stages, story, battle engine, save
src/audio    Step sequencer and sound effects
src/ui       React screens
tools        Balance and campaign simulators, art sheet and browser play scripts
```

Some easy things to change:

- **Add a keeper:** draw them in `src/art/cast.ts`, then add their stats and lines in `src/game/keepers.ts` and two episodes in `src/game/story.ts`.
- **Change the odds:** `RATES` and `PITY5` in `src/game/store.ts`. Update the text in `src/ui/Summon.tsx` to match.
- **Check difficulty after a change:** `npx esbuild tools/progress.ts --bundle --platform=node --format=esm --outfile=/tmp/p.mjs && node /tmp/p.mjs`

Progress is saved in the browser's local storage. Settings has a save code for moving to another device.

## Licence

Code and art are under the [MIT licence](LICENSE). The fonts, Dela Gothic One and Zen Maru Gothic, are under the SIL Open Font License.
