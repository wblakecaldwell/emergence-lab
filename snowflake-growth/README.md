# Dendritic Snowflakes

> **Six-fold symmetry from local vapor diffusion** — *Growth & Morphogenesis*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/snowflake-growth/)** · [All Simulations](../README.md)

![Dendritic Snowflakes simulation preview](../previews/snowflake-growth.gif)

## What You're Seeing

Snowflakes look hand-carved, yet every arm grows independently from the exact same hexagonal crystal lattice. Water vapor diffuses through the air and freezes onto ice tips, which deplete local vapor and shield neighboring valleys—creating branching dendrites tuned by humidity and cold.

- **Local rule:** Diffuse mobile water vapor across 6 hex neighbors; freeze receptive border cells as vapor accumulates.
- **Emergent behavior:** Crisp six-fold stellar dendrites, faceted plates, and fernlike crystals sculpted purely by local diffusion.

### Try It

Switch presets in controls to cross between plates and dendrites, or click to plant a second crystal.

- **Controls:** Background vapor (β) · Freezing rate (γ) · Preset
- **Presets / Modes:** Stellar Dendrite · Fern Plate · Hollow Column · Frost Star
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Snow crystals exhibit six-fold symmetry because ice Ih has a hexagonal molecular lattice, yet each crystal’s unique branching morphology is sculpted by **diffusion-limited vapor transport** and attachment kinetics. This simulation follows **Clifford Reiter’s (2005) hexagonal cellular automaton**, where mobile water vapor diffuses across 6 hex neighbors while receptive ice-border cells freeze once vapor accumulates, reproducing stellar dendrites, fern plates, and frost stars as background vapor (`β`) and freezing rate (`γ`) vary.

### References & Further Reading

- **Wikipedia:** [Snowflake](https://en.wikipedia.org/wiki/Snowflake)
- Reiter, C. A. (2005). *A local cellular model for snow crystal growth*. Chaos, Solitons & Fractals.
- Libbrecht, K. G. (2005). *The physics of snow crystals*. Reports on Progress in Physics.

## Technical Implementation

HTML5 Canvas 2D in `main.js` stepping a hexagonal-grid `Float32Array` vapor/ice field with separate receptive/non-receptive diffusion passes, preset parameter regimes (`Stellar Dendrite`, `Fern Plate`, `Hollow Column`, `Frost Star`), and interactive seeding.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/snowflake-growth/`

## Explore More

- **More in Growth & Morphogenesis:** [Arrows](../arrows/) · [Turing Patterns](../reaction-diffusion/) · [Frost & Lightning (DLA)](../crystal-growth/) · [Leaf Venation](../leaf-venation/)
- **Gallery:** [Back to all 36 simulations](../README.md)
