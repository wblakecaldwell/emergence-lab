# Turing Patterns

> **How nature paints stripes and spots** — *Growth & Morphogenesis*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/reaction-diffusion/)** · [All Simulations](../README.md)

![Turing Patterns simulation preview](../previews/reaction-diffusion.gif)

## What You're Seeing

In 1952 Alan Turing showed how two diffusing chemicals—an activator and an inhibitor—can break symmetry and sculpt biological patterns. Tiny changes in feed and kill rates shift the same equations between coral, fingerprints, spots, and dividing cells.

- **Local rule:** Chemical A feeds in while B consumes A to replicate; both diffuse at different speeds across the grid.
- **Emergent behavior:** Self-organizing coral labyrinths, leopard spots, pulsing waves, and cell-like mitosis.

### Try It

Drag anywhere to seed chemical B, or switch pattern presets in controls to explore Turing regimes.

- **Controls:** Pattern species · Feed rate (f) · Kill rate (k)
- **Presets / Modes:** Coral · Leopard · Mitosis · Waves
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

In 1952, Alan Turing proposed that chemical morphogenesis can arise when an **activator** and a faster-diffusing **inhibitor** react and diffuse across tissue—breaking spatial uniformity through a diffusion-driven instability. This simulation implements the **Gray–Scott** reaction-diffusion PDEs (`∂u/∂t = D_u ∇²u - uv² + f(1-u)`, `∂v/∂t = D_v ∇²v + uv² - (f+k)v`), where tiny shifts in feed rate `f` and kill rate `k` sweep across coral labyrinths, leopard spots, mitotic cells, and pulsing waves.

### References & Further Reading

- **Wikipedia:** [Turing pattern](https://en.wikipedia.org/wiki/Turing_pattern)
- Turing, A. M. (1952). *The Chemical Basis of Morphogenesis*. Philosophical Transactions of the Royal Society B.
- Pearson, J. E. (1993). *Complex Patterns in a Simple System*. Science.

## Technical Implementation

HTML5 Canvas 2D + `ImageData` in `main.js`. Integrates double-buffered `Float32Array` concentration fields for chemicals A and B using a 9-point discrete Laplacian stencil, multiple sub-steps per frame, and interactive chemical-B seeding.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/reaction-diffusion/`

## Explore More

- **More in Growth & Morphogenesis:** [Arrows](../arrows/) · [Frost & Lightning (DLA)](../crystal-growth/) · [Leaf Venation](../leaf-venation/) · [Differential Growth](../differential-growth/)
- **Gallery:** [Back to all 36 simulations](../README.md)
