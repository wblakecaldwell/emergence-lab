# Foxes, Rabbits & Grass

> **Living spatial waves of ecology** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/predator-prey/)** · [All Simulations](../README.md)

![Foxes, Rabbits & Grass simulation preview](../previews/predator-prey.gif)

## What You're Seeing

Grass spreads into empty soil, rabbits graze grass to multiply, and foxes hunt nearby rabbits to survive. Instead of settling into a static balance, these local appetites chase one another across the map in sweeping boom-and-bust ecological waves.

- **Local rule:** Grass regrows locally; rabbits move, eat grass, and breed; foxes hunt adjacent rabbits or starve.
- **Emergent behavior:** Self-sustaining spiral and traveling waves of grass, rabbits, and foxes across the landscape.

### Try It

Drag anywhere to drop foxes, rabbits, or grass (switch brush in controls) and watch ripples spread.

- **Controls:** Drop species · Grass regrowth
- **Presets / Modes:** Foxes · Rabbits · Grass
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

While the classic **Lotka–Volterra** ordinary differential equations predict uniform boom-and-bust population cycles, placing predators, prey, and vegetation on a 2D spatial lattice unlocks richer **spatiotemporal ecology**. Local grazing and hunting generate sweeping traveling waves and spiral fronts that allow populations to coexist stably across the landscape even when a well-mixed model would crash to extinction.

### References & Further Reading

- **Wikipedia:** [Lotka–Volterra equations](https://en.wikipedia.org/wiki/Lotka%E2%80%93Volterra_equations)
- Lotka, A. J. (1925). *Elements of Physical Biology*; Volterra, V. (1926). *Fluctuations in the Abundance of a Species*.
- Hassell, M. P., Comins, H. N., & May, R. M. (1991). *Spatial structure and chaos in insect population dynamics*. Nature.

## Technical Implementation

HTML5 Canvas 2D + `ImageData` in `main.js`. Simulates a three-layer spatial ecosystem (regrowing grass grid + mobile rabbit and fox agents with energy budgets, grazing/hunting, and reproduction) plus species-drop brushes.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/predator-prey/`

## Explore More

- **More in Swarms & Biology:** [Murmuration](../starlings/) · [Ant Colony Foraging](../ant-colony/) · [Physarum Slime Mold](../slime-mold/) · [Termite Woodchips](../termite-mound/)
- **Gallery:** [Back to all 36 simulations](../README.md)
