# Installation

## Requirements

- Any modern browser (Chrome, Firefox, Edge, Safari — WebGL2 required for
  the 3D character overlay).
- A static file server. The game uses ES modules (`<script type="module">`),
  which browsers block from `file://` for security — you need `http://`.

## Run locally

Pick any one:

```bash
# Node (no install needed)
npx serve .

# Python 3
python3 -m http.server 8080

# PHP
php -S localhost:8080
```

Open the printed local URL (e.g. `http://localhost:8080`).

## No build step

There is no bundler, no `npm install`, no compilation. All game code is
plain ES modules imported directly by the browser; Phaser and Three.js are
loaded from CDN in `index.html`. This keeps the project trivially easy to
host anywhere that serves static files.

## Verifying it works

1. The main menu should appear with a **Play / Characters / Settings** glass
   panel.
2. Click **Play** — a default blue runner should be auto-running against a
   forest background.
3. Press **Space** to jump, **Down Arrow** to slide.
4. Click **Characters** → **Upload Character** and pick any `.glb`/`.gltf`
   file (many free samples exist at
   `https://github.com/KhronosGroup/glTF-Sample-Assets`) to confirm the 3D
   upload pipeline works end-to-end.

If anything fails, check the browser console first — see
`documentation/DEPLOYMENT.md`'s Troubleshooting section.
