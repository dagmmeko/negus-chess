# Negus Chess · ንጉሥ ቼዝ

A 3D chess game with an Ethiopian theme. Three piece sets, four boards, figures that walk, run and fight, eight famous games to watch, and generated sound effects, with krar music as an option. Play the computer at five measured levels, a friend on the same screen, or a friend anywhere by sending each other a link.

Plain HTML and JavaScript with no build step. Three.js r128 and the Noto Ethiopic fonts are in `vendor/`, so the game needs nothing from other sites.

## Run it

```
npx serve .
```

Open it through a server rather than as a file, because the computer player runs in a web worker.

## Deploy

On Vercel, import the repository with the framework preset set to "Other" and no build command.

Visits are counted with Vercel Web Analytics. Enable it under Analytics in the Vercel project, then redeploy.

## Android app

`android/` holds a small app that carries the whole game inside it and plays offline. `android/build.sh` makes an APK to install directly and an AAB for Google Play; its first lines list what it needs. The signing key is not in this repository.

## Files

- `index.html`: page, menus and styles
- `app.js`: 3D stage, animation, input and game flow
- `engine.js`: chess rules and computer player
- `sculpt.js`: turns simple shapes into smooth meshes
- `pieces.js`: the three piece sets and their joints
- `medals.js`: the cut-out emblems that replace the figures in top view
- `rigs.js`: walking, running, idle motion and fights
- `games.js`: famous games to watch, each at its own link such as `#immortal`
- `boards.js`: board artwork and scenery
- `sound.js`: generated music and effects
