# Abelian Sandpile

> **Self-organized criticality in sand** — *Physics & Criticality*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/sandpile/)** · [All Simulations](../README.md)

![Abelian Sandpile simulation preview](../previews/sandpile.gif)

## What You're Seeing

Drop grains onto a grid and enforce one dead-simple avalanche rule: any cell holding 4 or more grains spills one to each of its four neighbors. That cascade alone unfolds into intricate, symmetrical fractal mandalas and power-law avalanches.

- **Local rule:** Whenever a cell reaches 4 grains, subtract 4 and add 1 grain to each orthogonal neighbor.
- **Emergent behavior:** Stained-glass fractal patterns with crisp geometric domains born purely from integer toppling.

### Try It

Click anywhere to drop 4,000 extra grains and watch a fresh cascade ripple outward.

- **Controls:** Color palette
- **Presets / Modes:** Stained Gold · Deep Reef · Ultraviolet
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

The **Abelian sandpile model** (Bak–Tang–Wiesenfeld, 1987) is the foundational model of **self-organized criticality (SOC)**. Repeatedly adding grains and toppling any site with 4 or more grains drives the system—without external parameter tuning—to a critical state exhibiting power-law avalanche size distributions and rich algebraic structure (the sandpile group), whose identity element forms intricate stained-glass fractals.

### References & Further Reading

- **Wikipedia:** [Abelian sandpile model](https://en.wikipedia.org/wiki/Abelian_sandpile_model)
- Bak, P., Tang, C., & Wiesenfeld, K. (1987). *Self-organized criticality: An explanation of the 1/f noise*. Physical Review Letters.
- Dhar, D. (1990). *Self-organized critical state of sandpile automaton models*. Physical Review Letters.

## Technical Implementation

HTML5 Canvas 2D + `ImageData` in `main.js`. Runs high-throughput integer toppling sweeps over a 2D `Int32Array` height grid with multiple color palettes and click-to-drop 4,000-grain bursts.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/sandpile/`

## Explore More

- **More in Physics & Criticality:** [Ising Phase Transition](../ising-magnet/) · [Forest Fire (SOC)](../forest-fire/) · [Chladni Wave Nodes](../chladni-patterns/)
- **Gallery:** [Back to all 36 simulations](../README.md)
