# CHASE — AI-Character Endless Runner

A browser-based endless runner (Chrome-Dino-inspired) built with **Phaser 3**
for 2D physics/gameplay and **Three.js** for a fully 3D, user-uploadable
character rendered in a synced overlay. No build step, no installation —
open `index.html` (or deploy the folder) and play.

## Quick start

```bash
# any static file server works — ES modules need http(s), not file://
npx serve .
# or
python3 -m http.server 8080
```
Then open the printed URL in a browser.

## What's actually implemented

- Full endless-runner loop: auto-run, jump, double jump, slide, procedural
  obstacles, procedural parallax themes, weather, difficulty ramp, coins,
  achievements, high score — all in `src/`.
- **Upload Character**: drop in a `.glb`/`.gltf`/`.vrm` (`.fbx` experimental)
  and the game auto-scales it to Dino height, centers it, builds a collision
  box, detects skeleton/bones/materials/animation clips, and lets you map
  clip names onto the game's 7 animation states (or falls back to built-in
  motion so the character is **always playable**, animated or not).
- Character Manager: 3D preview with rotate/zoom/pan, rename, duplicate,
  delete, per-model stats (size, tris, materials, bones), validation
  messages with fix suggestions.
- Settings: graphics quality, FPS cap, volumes, difficulty, language,
  theme override, colorblind/high-contrast/reduced-motion accessibility.
- Save system: LocalStorage for settings/scores/achievements/theme unlocks,
  IndexedDB for the (potentially large) uploaded model binaries.
- Object pooling for obstacles, procedural textures (zero external art
  dependency), responsive `Phaser.Scale.FIT` canvas.

## Honest scope notes

This was built from a very large "AAA, everything" brief. A few areas are
implemented as a **real, working, extensible baseline** rather than a fully
exhaustive version — see `documentation/CUSTOMIZATION.md` for exactly what
to extend and how:

- **VRM** loads and plays as a standard rigged glTF model. True VRM features
  (spring-bone jiggle physics, blend-shape facial expressions) need the
  `@pixiv/three-vrm` runtime, which is loaded from CDN and used automatically
  *when present*; without it, `.vrm` files still work, just without those
  extras. The UI always tells you which mode a given file loaded in.
- **Audio** is wired to load real files from `assets/audio/*.mp3` (see that
  folder's `README.txt`) but no royalty-bearing MP3s are bundled — every
  sound cue no-ops gracefully until you drop your own files in.
- **Art** for backgrounds/obstacles is generated procedurally at runtime
  (see `src/utils/TextureGenerator.js`) instead of shipping hand-drawn
  sprites, so the project runs with zero missing-asset errors out of the
  box. Swapping in real art is a documented one-line change per asset.

## Folder structure

```
index.html
src/
  config.js            data-driven themes/obstacles/animation-states/settings
  main.js               app bootstrap, 3D overlay sync, UI wiring
  style.css
  scenes/                Phaser scenes (Boot, Game)
  managers/              SaveManager, AudioManager, ThemeManager,
                         ObstacleManager, InputManager, CharacterManager,
                         CharacterRenderer
  ui/                    HTML-overlay screen controllers
  utils/                 TextureGenerator, ObjectPool
assets/
  audio/                 drop your .mp3 files here (see README.txt)
  characters/, backgrounds/, obstacles/   reserved for real art/models
documentation/
  INSTALLATION.md
  CUSTOMIZATION.md
  DEPLOYMENT.md
```

See `documentation/` for installation, customization (new characters,
sounds, themes, obstacles), deployment, and troubleshooting.
