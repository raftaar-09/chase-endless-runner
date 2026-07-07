# Deployment

The project is a static site (HTML/CSS/JS + CDN libraries) — any static
host works, free tier included.

## GitHub Pages
1. Push this folder to a GitHub repo.
2. Repo Settings → Pages → Source: `main` branch, `/ (root)`.
3. Your game is live at `https://<user>.github.io/<repo>/`.

## Netlify
1. Drag-and-drop the project folder onto https://app.netlify.com/drop, **or**
2. Connect the GitHub repo — build command: none, publish directory: `/`.

## Vercel
```bash
npm i -g vercel
vercel
```
Accept defaults (no build command, static project).

## Cloudflare Pages
Connect the repo in the Cloudflare dashboard → Pages → build command:
none, output directory: `/`.

---

# Performance Notes

- **Object pooling**: obstacles are recycled via `utils/ObjectPool.js`
  instead of being destroyed/recreated every spawn.
- **Procedural textures are cached**: `TextureGenerator` checks
  `scene.textures.exists(key)` before generating, so each theme/obstacle
  texture is only ever drawn once per session.
- **Graphics Quality setting** (Settings screen) is intended as the hook for
  scaling particle counts / pixel ratio down on `low`/`medium` — see
  `ThemeManager._buildWeather` and `CharacterRenderer`'s
  `renderer.setPixelRatio` call if you want to wire the setting through
  directly (currently persisted but not yet load-bearing on quality — a good
  first extension, see CUSTOMIZATION.md).
- **3D character overlay** only runs when a custom (non-default) character
  is active; the default runner uses cheap 2D Phaser sprites with zero
  Three.js/WebGL overhead.
- Target 60 FPS on mid-range laptops/phones; the FPS Limit setting is
  persisted for a future `game.loop.forceSetTimeOut` / rAF-throttle hookup
  if you need a hard cap on very low-end devices.

---

# Troubleshooting

**Blank page / console error about modules or CORS**
You opened `index.html` directly from disk (`file://`). Serve it over
`http://` instead — see `documentation/INSTALLATION.md`.

**"THREE is not defined" or character upload silently fails**
The CDN scripts in `index.html` didn't load (offline, ad-blocker, or
corporate proxy blocking `cdnjs.cloudflare.com` / `cdn.jsdelivr.net`).
Check the Network tab; if blocked, download the specific library builds
and reference them locally instead of via CDN URL.

**Uploaded character looks tiny/huge/off-center**
`CharacterManager._autoScaleAndCenter` scales by the model's *current*
bounding-box height, so a model exported with extra empty space or a
non-standard up-axis can scale oddly. Try re-exporting with the model at
its natural rest pose and Y-up orientation.

**No sound at all**
This is expected until you drop real files into `assets/audio/` (see that
folder's `README.txt`) — audio failures are silent by design so the game
is always playable without shipped audio assets.

**Uploaded file rejected as "too large"**
Files over 80MB are blocked to protect IndexedDB/browser memory. Compress
textures or use Draco/meshopt geometry compression in your export pipeline.

**Progress isn't saved between sessions**
Check that the browser isn't in a private/incognito window with storage
disabled, and that LocalStorage/IndexedDB aren't blocked by a privacy
extension for this site.
