# Монстрик Аро — Aro's Fruit Catch

A mobile-friendly Phaser 3 arcade catcher built from the GDD at
`gdd_aro_fruit_catch.md`. Pure JavaScript — no bundler, no React, no Vite.

## Run locally

The game must be served over HTTP (browsers refuse to load assets via `file://`).
From this folder, pick any of:

```sh
# Python (preinstalled on macOS/Linux, easy to grab on Windows)
python -m http.server 8080

# Node (if you have it)
npx serve -p 8080 .
```

Then open <http://localhost:8080> on desktop or mobile (same Wi-Fi).

## Project layout

```
index.html                  HTML shell (loads Phaser CDN + scene files)
public/assets/              All PNG art used by the game
src/
  config/Config.js          Tunable constants (speeds, scoring, paths)
  main.js                   Phaser game instantiation + scale config
  scenes/
    BootScene.js            Loads logo for the loading bar
    PreloadScene.js         Loads every asset with progress bar
    MainMenuScene.js        Title screen (Грати / Вихід)
    GameScene.js            Core gameplay loop
    UIScene.js              HUD overlay (score, super bar, pause)
    GameOverScene.js        Win badge / Game Over + restart
```

## Controls

- **Desktop:** ◄ / ► arrow keys to move, **Enter** / click to start.
- **Mobile:** tap the left or right side of the screen to walk that way.

## Tuning

Edit `src/config/Config.js` to change scoring, fall speeds, spawn intervals,
difficulty escalation cadence, hitbox sizes, or asset filenames. Every
gameplay value from the GDD lives there.

## Mobile optimisations

- `Phaser.Scale.FIT` + `CENTER_BOTH` for any aspect ratio.
- `touch-action: none`, viewport-fit cover, double-tap zoom disabled.
- Game pauses when the tab is hidden to save battery.
- Tap zones are 60 px wide deadzone in the centre to avoid accidental input.
- Ghost trail uses a single pre-rendered motion-blur sprite — no shaders.
- Particles for catches are cheap circles tweened once and destroyed.
