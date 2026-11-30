# Arrows

> **Self-packing geometry from 3 seeds** — *Growth & Morphogenesis*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/arrows/)** · [All Simulations](../README.md)

![Arrows simulation preview](../previews/arrows.gif)

## What You're Seeing

Starting from three arrows radiating at 120°, new arrows sprout one by one from the open midpoint closest to the center. Every sprout picks an outward angle and shortens itself if needed so no two segments ever touch or cross.

- **Local rule:** Find the closest unused midpoint, branch at 30°–75° outward, and trim length to avoid all collisions.
- **Emergent behavior:** An intricate, space-filling radial lattice that looks hand-drawn yet follows one geometric rule.

### Try It

Drag to wiggle the structure, double-click a line to prune it, or double-click empty space to plant a new seed.

- **Controls:** Thermal Insulation · Min arrow length · Max arrow length · Arrowhead length · Min line gap · Min new arrow angle · Max new arrow angle · Growth rate · Chaos · Decay interval · Decay duration · New body interval · Canvas style
- **Presets / Modes:** Dark Ink · Notebook Paper
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Space-filling branching structures appear across botany, vascular systems, and generative geometry whenever growth fronts compete for unoccupied territory. By always expanding from the open midpoint closest to the origin and trimming segment length to avoid self-intersection, a purely local collision constraint produces a globally balanced radial tessellation without any central layout solver.

### References & Further Reading

- **Wikipedia:** [Space-filling tree](https://en.wikipedia.org/wiki/Space-filling_tree)
- Prusinkiewicz, P. & Lindenmayer, A. (1990). *The Algorithmic Beauty of Plants*.

## Technical Implementation

HTML5 Canvas 2D simulation in `main.js` maintaining a tree of directed arrow segments with collision/clearance testing, spring-like thermal wiggle physics, optional chaos decay cascades, branch pruning on double-click, and automatic camera framing.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/arrows/`

## Explore More

- **More in Growth & Morphogenesis:** [Turing Patterns](../reaction-diffusion/) · [Frost & Lightning (DLA)](../crystal-growth/) · [Leaf Venation](../leaf-venation/) · [Differential Growth](../differential-growth/)
- **Gallery:** [Back to all 36 simulations](../README.md)
