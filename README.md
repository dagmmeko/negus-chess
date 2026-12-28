# Negus Chess · ንጉሥ ቼዝ

A 3D chess game with an Ethiopian theme. Three piece sets, four boards, figures that walk, run and fight, eight famous games to watch, and generated sound effects, with krar music as an option. Play the computer at five measured levels, a friend on the same screen, or a friend anywhere: send an invite, and the game starts when they come in.

Plain HTML and JavaScript with no build step. Three.js r128 and the Noto Ethiopic fonts are in `vendor/`, so the game needs nothing from other sites.

## Run it

```
npx serve .
```

Open it through a server rather than as a file, because the computer player runs in a web worker. Online games need the function too: use `npx vercel dev`.

## Deploy

On Vercel, import the repository with the framework preset set to "Other" and no build command. Online games use one function, `api/room.mjs`, with Vercel's Runtime Cache, so there is no database to set up. A room lasts up to a day; if the cache drops it sooner, the two phones put it back.

Visits are counted with Vercel Web Analytics. Enable it under Analytics in the Vercel project, then redeploy.

## Android app

`android/` holds a small app that carries the whole game inside it and plays offline, apart from games with a friend online. `android/build.sh` makes an APK to install directly and an AAB for Google Play; its first lines list what it needs. The signing key is not in this repository.

## Files

- `index.html`: page, menus and styles
- `app.js`: 3D stage, animation, input and game flow
- `engine.js`: chess rules and computer player
- `lib/room.mjs`, `api/room.mjs`: the room two friends share when they play online
- `clay.js`: worker that shapes the figures while the menu opens
- `sculpt.js`: turns simple shapes into smooth meshes
- `pieces.js`: the three piece sets and their joints
- `medals.js`: the cut-out emblems that replace the figures in top view
- `rigs.js`: walking, running, idle motion and fights
- `games.js`: famous games to watch, each at its own link such as `#immortal`
- `boards.js`: board artwork and scenery
- `sound.js`: generated music and effects
