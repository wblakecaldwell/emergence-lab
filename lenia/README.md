# Lenia Microbes

> **Continuous artificial lifeforms** — *Artificial Life*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/lenia/)** · [All Simulations](../README.md)

![Lenia Microbes simulation preview](../previews/lenia.gif)

## What You're Seeing

Lenia generalizes Conway’s Game of Life from discrete 0/1 pixels and jumps into smooth, continuous space, time, and states. Each cell integrates a ring-shaped neighborhood kernel and grows or shrinks gently, giving rise to organic, swimming creatures.

- **Local rule:** Convolve each cell with a smooth ring kernel and apply a bell-shaped growth function over time.
- **Emergent behavior:** Gliding, pulsing, amoeba-like digital organisms that bend, collide, and sometimes self-replicate.

### Try It

Click anywhere to spawn a new Lenia microbe in the petri dish and watch them interact.

- **Controls:** Growth center (μ) · Growth width (σ)
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Created by Bert Wang-Chak Chan (2019), **Lenia** generalizes Conway’s Game of Life to continuous space, continuous time, and continuous cell states `[0, 1]`. Each cell convolves its neighborhood with a smooth ring-shaped kernel `K` and updates via a bell-shaped growth mapping `G(u; μ, σ)`, yielding hundreds of lifelike, self-stabilizing soliton species (*Orbium*, *Scutium*, etc.) that glide, deform, and interact.

### References & Further Reading

- **Wikipedia:** [Lenia](https://en.wikipedia.org/wiki/Lenia)
- Chan, B. W.-C. (2019). *Lenia: Biology of Artificial Life*. Complex Systems.

## Technical Implementation

GPU-accelerated **WebGL2** simulation in `main.js` using ping-pong floating-point framebuffers to compute the 2D ring-kernel convolution and smooth growth update in real time, with interactive `Orbium` spawning and live `μ`/`σ` sliders.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/lenia/`

## Explore More

- **More in Artificial Life:** [Growing Neural CA](../nca-baseline/) · [Living Petri Dish (NCA Lab)](../nca-lab/) · [Particle Life](../particle-life/) · [Cyclic Microbes](../cyclic-ecosystem/)
- **Gallery:** [Back to all 36 simulations](../README.md)
