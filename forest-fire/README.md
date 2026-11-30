# Forest Fire (SOC)

> **Wildfires at the edge of criticality** — *Physics & Criticality*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/forest-fire/)** · [All Simulations](../README.md)

![Forest Fire (SOC) simulation preview](../previews/forest-fire.gif)

## What You're Seeing

In the Drossel-Schwabl forest fire model, trees sprout slowly across empty soil while rare lightning strikes ignite whatever connected stand they hit. Without any central tuning, the landscape self-organizes into a critical patchwork of small clearings and occasional sweeping megafires.

- **Local rule:** Empty soil sprouts trees at a slow rate; rare lightning ignites a tree and spreads through adjacent canopy.
- **Emergent behavior:** Self-organized criticality—shifting forest age domains and crackling wildfire fronts across every scale.

### Try It

Click or drag to strike lightning, or switch brushes in controls to plant groves or draw rocky firebreaks.

- **Controls:** Tree growth rate (p) · Lightning rate (f) · Brush mode
- **Presets / Modes:** Ignite Fire · Plant Trees · Firebreak Rock
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

The **Drossel–Schwabl (1992) forest-fire model** is a classic cellular automaton of **self-organized criticality**. Empty tiles grow trees at probability `p`, while rare lightning strikes ignite a tree at probability `f ≪ p`, burning its entire connected cluster. Without external tuning, tree density self-adjusts near the percolation threshold, generating shifting age-domain mosaics and heavy-tailed wildfire size distributions.

### References & Further Reading

- **Wikipedia:** [Forest-fire model](https://en.wikipedia.org/wiki/Forest-fire_model)
- Drossel, B. & Schwabl, F. (1992). *Self-organized critical forest-fire model*. Physical Review Letters.

## Technical Implementation

HTML5 Canvas 2D + `ImageData` in `main.js` updating a discrete state grid (`empty`, `tree`, `burning`, `rock`) with configurable growth rate `p`, lightning rate `f`, and interactive Ignite / Plant / Firebreak Rock brushes.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/forest-fire/`

## Explore More

- **More in Physics & Criticality:** [Abelian Sandpile](../sandpile/) · [Ising Phase Transition](../ising-magnet/) · [Chladni Wave Nodes](../chladni-patterns/)
- **Gallery:** [Back to all 36 simulations](../README.md)
