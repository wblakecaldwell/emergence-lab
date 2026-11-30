# Murmuration

> **How a flock moves as one mind** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/starlings/)** · [All Simulations](../README.md)

![Murmuration simulation preview](../previews/starlings.gif)

## What You're Seeing

Hundreds of starlings wheel through the sky in shimmering ribbons with no leader and no choreography. Each bird tracks a fixed count of neighbors rather than a fixed distance, so waves of turning propagate almost instantaneously across the entire flock.

- **Local rule:** Every bird aligns with, coheres toward, and avoids crowding only its 7 nearest topological neighbors.
- **Emergent behavior:** Fluid, twisting three-dimensional ribbons that split, braid, and re-fuse around predators.

### Try It

Drag quickly to slice through the flock, or press and hold to create a rising thermal.

- **Controls:** Flock size · Topological neighbors (k) · Banking shimmer · Ribbon tightness
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Field measurements of European starling flocks (*Sturnus vulgaris*) over Rome revealed that birds do not interact with neighbors within a fixed metric radius. Instead, each bird tracks a fixed **topological distance** of roughly 6–7 nearest neighbors, regardless of how compressed or stretched the flock becomes. This keeps the flock cohesive under sudden predator attacks and allows directional waves to propagate with scale-free correlation lengths across thousands of individuals.

### References & Further Reading

- **Wikipedia:** [Flocking](https://en.wikipedia.org/wiki/Flocking)
- Reynolds, C. W. (1987). *Flocks, Herds, and Schools: A Distributed Behavioral Model*. SIGGRAPH.
- Ballerini, M. et al. (2008). *Interaction ruling animal collective behavior depends on topological rather than metric distance*. PNAS.

## Technical Implementation

Modular vanilla JS (`src/flock.js`, `src/renderer.js`, `src/themes.js`, `src/audio.js`) simulating a 3D boid-like flock with configurable topological neighbor count (*k*), banking-angle light shimmer, and 3D-to-2D perspective projection on HTML5 Canvas.

- **Directory files:** `index.html`, `src/`, `style.css`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css` (with custom theme styles in `style.css`)
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/starlings/`

## Explore More

- **More in Swarms & Biology:** [Ant Colony Foraging](../ant-colony/) · [Physarum Slime Mold](../slime-mold/) · [Termite Woodchips](../termite-mound/) · [Synchronizing Fireflies](../fireflies/)
- **Gallery:** [Back to all 36 simulations](../README.md)
