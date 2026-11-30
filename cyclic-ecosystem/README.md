# Cyclic Microbes

> **Rock-paper-scissors spiral galaxies** — *Artificial Life*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/cyclic-ecosystem/)** · [All Simulations](../README.md)

![Cyclic Microbes simulation preview](../previews/cyclic-ecosystem.gif)

## What You're Seeing

Three competing microbial species form a closed food loop: Magenta consumes Cyan, Cyan consumes Gold, and Gold consumes Magenta. Because no single species can dominate forever, local territorial battles curl into endlessly rotating spiral waves.

- **Local rule:** Each cell only interacts with its immediate neighbors in a cyclic three-way predator-prey loop.
- **Emergent behavior:** Self-sustaining, interlocking spiral galaxies that preserve biodiversity through spatial waves.

### Try It

Drag across the petri dish to stir the populations and nucleate fresh spiral centers.

- **Controls:** Infection threshold
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Intransitive **rock-paper-scissors** competition (A beats B, B beats C, C beats A) stabilizes biodiversity in real microbial ecosystems such as colicinogenic *E. coli* strains and side-blotched lizards. When dispersal and interaction are local in 2D space, none of the three species can globally extinguish its prey; instead, chasing fronts curl around topological defects into persistent rotating spiral waves.

### References & Further Reading

- **Wikipedia:** [Rock paper scissors § Bacteria](https://en.wikipedia.org/wiki/Rock_paper_scissors#Bacteria)
- Kerr, B. et al. (2002). *Local dispersal promotes biodiversity in a real-life game of rock-paper-scissors*. Nature.
- Reichenbach, T., Mobilia, M., & Frey, E. (2007). *Mobility promotes and jeopardizes biodiversity in rock-paper-scissors games*. Nature.

## Technical Implementation

HTML5 Canvas 2D + `ImageData` in `main.js`. Updates a 2D cyclic cellular automaton grid using typed arrays, Moore-neighborhood predator threshold counts, and pointer-driven population stirring.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/cyclic-ecosystem/`

## Explore More

- **More in Artificial Life:** [Growing Neural CA](../nca-baseline/) · [Living Petri Dish (NCA Lab)](../nca-lab/) · [Particle Life](../particle-life/) · [Langton's Ant](../langtons-ant/)
- **Gallery:** [Back to all 36 simulations](../README.md)
