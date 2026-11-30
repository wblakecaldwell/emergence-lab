# Frost & Lightning (DLA)

> **Frost and lightning from random walks** — *Growth & Morphogenesis*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/crystal-growth/)** · [All Simulations](../README.md)

![Frost & Lightning (DLA) simulation preview](../previews/crystal-growth.gif)

## What You're Seeing

Diffusion-Limited Aggregation (DLA) models how frost ferns, coral, and lightning bolts branch. Wandering particles bounce around at random until they touch the frozen cluster; protruding tips intercept newcomers first, shielding the valleys behind them.

- **Local rule:** Particles perform a pure random walk and permanently freeze the instant they touch the cluster.
- **Emergent behavior:** Delicate, scale-free fractal tendrils whose branching geometry emerges purely from tip shielding.

### Try It

Click anywhere to plant an extra seed crystal and watch neighboring structures compete for walkers.

- **Controls:** Stickiness
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

**Diffusion-Limited Aggregation (DLA)** (Witten & Sander, 1981) models growth processes limited by diffusive transport, including electrodeposition, dielectric breakdown (lightning), mineral dendrites, and frost. Because random-walking particles are overwhelmingly captured by protruding tips before they can penetrate deep bays (the **Mullins–Sekerka / screening instability**), the cluster self-organizes into a scale-free fractal with Hausdorff dimension ~1.71 in 2D.

### References & Further Reading

- **Wikipedia:** [Diffusion-limited aggregation](https://en.wikipedia.org/wiki/Diffusion-limited_aggregation)
- Witten, T. A. & Sander, L. M. (1981). *Diffusion-Limited Aggregation, a Kinetic Critical Phenomenon*. Physical Review Letters.

## Technical Implementation

HTML5 Canvas 2D + `ImageData` in `main.js` simulating parallel random walkers on a discrete lattice with configurable stickiness probability, spawn-radius bounding, and multi-seed crystal placement.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/crystal-growth/`

## Explore More

- **More in Growth & Morphogenesis:** [Arrows](../arrows/) · [Turing Patterns](../reaction-diffusion/) · [Leaf Venation](../leaf-venation/) · [Differential Growth](../differential-growth/)
- **Gallery:** [Back to all 36 simulations](../README.md)
