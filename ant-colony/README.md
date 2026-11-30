# Ant Colony Foraging

> **Shortest paths without a map** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/ant-colony/)** · [All Simulations](../README.md)

![Ant Colony Foraging simulation preview](../previews/ant-colony.gif)

## What You're Seeing

Individual ants wander almost blindly, leaving fading trails of blue home-scent as they search and bright orange food-scent on the return trip. Because shorter routes are traversed more frequently before scent evaporates, they naturally win out.

- **Local rule:** Follow stronger food or home pheromones probabilistically; reinforce the trail when carrying food home.
- **Emergent behavior:** Self-optimizing foraging highways that reroute automatically around newly placed barriers.

### Try It

Drag to paint fresh food sources, or switch to Wall in controls to build a maze.

- **Controls:** Brush tool · Colony size · Evaporation
- **Presets / Modes:** Food · Wall · Erase
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Foraging ants solve shortest-path optimization through **stigmergy**—indirect coordination via chemical traces left in the environment. Returning ants deposit food pheromone along their path; because shorter routes are completed more rapidly, pheromone accumulates faster than it evaporates on the shortest path, creating a positive feedback loop that dynamically adapts when obstacles appear.

### References & Further Reading

- **Wikipedia:** [Ant colony optimization algorithms](https://en.wikipedia.org/wiki/Ant_colony_optimization_algorithms)
- Dorigo, M., Maniezzo, V., & Colorni, A. (1996). *Ant System: Optimization by a Colony of Cooperating Agents*. IEEE Trans. SMC.
- Goss, S. et al. (1989). *Self-organized shortcuts in the Argentine ant*. Naturwissenschaften.

## Technical Implementation

HTML5 Canvas 2D with `ImageData` pixel rendering in `main.js`. Maintains separate 2D typed-array pheromone grids for home and food scents with diffusion/evaporation passes, plus interactive food/wall/eraser brushes.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/ant-colony/`

## Explore More

- **More in Swarms & Biology:** [Murmuration](../starlings/) · [Physarum Slime Mold](../slime-mold/) · [Termite Woodchips](../termite-mound/) · [Synchronizing Fireflies](../fireflies/)
- **Gallery:** [Back to all 36 simulations](../README.md)
