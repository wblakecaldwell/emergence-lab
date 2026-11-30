# Particle Life

> **Lifelike chemistry from a 5×5 table** — *Artificial Life*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/particle-life/)** · [All Simulations](../README.md)

![Particle Life simulation preview](../previews/particle-life.gif)

## What You're Seeing

Five particle species interact through a small matrix of short-range attraction and repulsion forces. Because forces can be asymmetric—species A chasing B while B flees A—inanimate dots spontaneously self-assemble into active, swimming structures.

- **Local rule:** Each color pair applies a fixed push or pull force within a short interaction radius.
- **Emergent behavior:** Self-propelled gliders, pulsing cell membranes, chasing snakes, and artificial organelles.

### Try It

Drag through the soup to stir clusters, or click Randomize in controls to discover new physics.

- **Controls:** Chemistry preset · Interaction range · Simulation speed
- **Presets / Modes:** Snakes · Membranes · Orbits · Randomize
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Particle Life demonstrates how breaking Newton’s third law (symmetry of action and reaction) creates **non-reciprocal active matter**. With a small matrix of pairwise short-range attraction and repulsion weights—where species A can attract B while B repels A—thermal-like particle soups spontaneously self-assemble into self-propelled gliders, rotating organelles, and self-sealing membranes.

### References & Further Reading

- **Wikipedia:** [Artificial life](https://en.wikipedia.org/wiki/Artificial_life)
- Ventrella, J. (2017). *Clusters* (asymmetric multi-species particle attraction).
- Fruchart, M. et al. (2021). *Non-reciprocal phase transitions*. Nature.

## Technical Implementation

HTML5 Canvas 2D simulation in `main.js` integrating multi-species particle positions and velocities with short-range core repulsion, asymmetric mid-range force matrices, velocity damping, toroidal wrapping, and preset/randomized interaction tables.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/particle-life/`

## Explore More

- **More in Artificial Life:** [Growing Neural CA](../nca-baseline/) · [Living Petri Dish (NCA Lab)](../nca-lab/) · [Cyclic Microbes](../cyclic-ecosystem/) · [Langton's Ant](../langtons-ant/)
- **Gallery:** [Back to all 36 simulations](../README.md)
