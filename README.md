# Emergence — 21 Interactive Local-Rule Simulations

A curated collection of 21 browser-based emergence demos where simple local rules produce complex, planned-looking global behavior.

## Running Locally

Because the demos use ES modules, serve `repo/` with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/` in your browser. Hover over any card on the main gallery to play its live GIF preview, or click to launch the full interactive simulation.

## Repository Layout

- `index.html` — Main showcase gallery with category filters and hover-to-animate GIF previews
- `shared/` — Shared HUD stylesheet (`demo.css`), simulation shell (`demo-shell.js`), and demo metadata (`catalog.js`)
- `previews/` — Static PNG thumbnails and animated GIF previews captured from each live demo
- `scripts/capture-previews.mjs` — Zero-dependency Chrome CDP + `ffmpeg` script to regenerate all 20 PNGs & GIFs
- `<demo-name>/` — 21 self-contained simulation subdirectories (`starlings`, `ant-colony`, `slime-mold`, `living-image`, `particle-life`, `termite-mound`, `reaction-diffusion`, `fireflies`, `cyclic-ecosystem`, `langtons-ant`, `traffic-waves`, `sandpile`, `crystal-growth`, `leaf-venation`, `game-of-life`, `lenia`, `crowd-lanes`, `honeycomb`, `predator-prey`, `ising-magnet`, `arrows`)
