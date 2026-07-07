# Customization Guide

Almost everything gameplay-facing is data-driven from **`src/config.js`**.
You rarely need to touch engine code (`scenes/`, `managers/`) to add content.

---

## Adding a new theme

Open `src/config.js` and add an entry to the `THEMES` array:

```js
{ id: 'lava_caves', name: 'Lava Caves', sky: ['#1a0505', '#4a1010'],
  ground: '#2a1005', accent: '#ff6b1a', weather: 'fog', ember: true }
```

- `sky`: two hex colors, top → bottom gradient.
- `ground`: the ground strip color; `accent` decorates it.
- `weather`: one of `sunny | rain | snow | fog | wind | thunder | night`.
- Optional flags: `neon`, `stars`, `ember`, `bubbles` add themed particle
  flourishes (see `ThemeManager._buildWeather`).

That's it — it's automatically included in the auto-rotation and the
Settings → Background Theme dropdown.

### Using real art instead of procedural backgrounds

`utils/TextureGenerator.js`'s `generateThemeTextures()` only runs `if
(!scene.textures.exists(key))`. Preload your own image with the same key
pattern (`bg_<themeId>_sky`, `bg_<themeId>_ground`) in `BootScene` and the
generator will be skipped automatically for that theme.

---

## Adding a new obstacle

Add an entry to `OBSTACLES` in `src/config.js`:

```js
{ id: 'spike_trap', kind: 'stone', w: 40, h: 30, ground: true, anim: 'none', damage: true }
```

- `kind` selects a procedural shape renderer in `TextureGenerator.js`'s
  `OBSTACLE_RENDERERS` map — reuse an existing one, or add your own function
  there (it receives a `Phaser.Graphics` instance and `w`/`h`).
- `anim` selects a per-frame motion behaviour in `ObstacleManager._animate`
  (`sway`, `flicker`, `hover`, `bob`, `flap`, `pulse`, `blink`, `flow`, or
  `none`). Add a new `case` there for custom motion.
- `ground: false` + `flyHeight: N` makes it an airborne obstacle (drone,
  bird, laser).
- `gap: true` marks a "must jump over, can't just avoid sideways" hazard
  (river, broken bridge).
- `standable: true` (with `ground: false`) makes it a moving platform the
  player can land on top of.

### Using real sprites instead of procedural obstacles

Same pattern as themes: `generateObstacleTexture()` skips generation if
`scene.textures.exists('obs_<id>')` is already true. Preload your own
spritesheet/image under that key in `BootScene`.

---

## Adding/replacing sounds

Drop MP3 files into `assets/audio/` using the exact filenames listed in
`src/config.js`'s `AUDIO_FILES` map (`jump.mp3`, `hit.mp3`, `bgmusic.mp3`,
etc.) — no code changes needed. `AudioManager` fetches each file on boot;
if a file is missing, that cue simply doesn't play (no errors, no crash).

To add a brand-new sound cue: add a `key: 'assets/audio/yourfile.mp3'` line
to `AUDIO_FILES`, then call `AudioManager.play('key')` wherever you need it.

---

## Adding a new 3D character (programmatically / for testing)

End users add characters via the in-game **Characters** screen (Upload
Character button). If you want to *ship* a bundled default character
instead of the procedural silhouette:

1. Put a `.glb` in `assets/characters/`.
2. In `main.js`, preload it and call `CharacterManager`'s internal loader
   path directly (see `parseStoredCharacter` for the loader shape) instead
   of requiring an upload — or simplest: on first run, fetch the file,
   convert to an `ArrayBuffer`, and call `CharacterManager.saveCharacter()`
   with a synthetic `meta`/`rawBuffer` pair, then `SaveManager.setActiveCharacterId(...)`.

## Animation states & mapping

The engine only ever asks for these 7 canonical states (`config.js` →
`ANIMATION_STATES`): `idle, run, jump, doubleJump, slide, hit, celebrate`.

On upload, `CharacterManager._autoMapAnimations` fuzzy-matches your clip
names against `ANIMATION_NAME_HINTS` (e.g. any clip with "run"/"sprint"/"jog"
in its name maps to `run`). You can always override the mapping manually in
the Character Manager's Animation Mapping panel before saving.

If a state has no mapped clip, `CharacterRenderer` uses simple built-in
fallback motion (a bob for running, a lean for sliding/jumping) so the
character is **never** frozen or invisible — this is the guarantee from the
original brief ("the uploaded character must always remain playable").

## VRM support — what's real vs. best-effort

`.vrm` files are valid glTF under the hood, so the base mesh/skeleton/
animation pipeline above works unconditionally. If the `@pixiv/three-vrm`
script (loaded via CDN in `index.html`) is present, `CharacterManager`
registers its `VRMLoaderPlugin` and you get proper VRM humanoid data; if
that CDN script fails to load (e.g. offline dev, blocked network), `.vrm`
files still load as plain glTF — you lose spring-bone jiggle physics and
blend-shape expressions, and the validation panel will tell you so. To make
VRM support first-class, integrate `@pixiv/three-vrm`'s humanoid retargeting
API more deeply in `CharacterRenderer.setCharacter()`.
