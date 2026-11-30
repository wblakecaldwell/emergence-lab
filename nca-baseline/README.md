# Growing Neural CA

> **Morphogenesis from a single pixel** — *Artificial Life*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/nca-baseline/)** · [All Simulations](../README.md)

![Growing Neural CA simulation preview](../previews/nca-baseline.gif)

## What You're Seeing

There is no hidden blueprint, coordinate grid, or template anywhere in this simulation. Every living cell runs the exact same tiny neural network (8,320 weights) looking only at its 3×3 neighborhood across RGBA color and 12 hidden chemical channels.

- **Local rule:** Each cell perceives its 3×3 neighbors, computes a neural update, and exchanges hidden morphogen signals.
- **Emergent behavior:** Complex creatures grow from 1 pixel and genuinely regenerate missing limbs after being sliced.

### Try It

Drag across the organism to slice off a section and watch neighboring cells coordinate its regrowth.

- **Controls:** Organism (10 trained models) · Eraser Radius · Growth Speed
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Growing Neural Cellular Automata (NCAs) model biological **morphogenesis** and **regeneration** using a single learned local update rule shared by every cell. Each cell has RGBA visible channels plus 12 hidden morphogen channels and observes only its 3×3 neighborhood via fixed Sobel-X, Sobel-Y, and Identity filters. Trained end-to-end with backpropagation through time and random damage during training, the same 8,320-parameter network grows a target organism from one seed pixel and repairs arbitrary cuts.

### References & Further Reading

- **Wikipedia:** [Morphogenesis](https://en.wikipedia.org/wiki/Morphogenesis)
- Mordvintsev, A., Randazzo, E., Niklasson, E., & Levin, M. (2020). *Growing Neural Cellular Automata*. Distill.

## Technical Implementation

Powered by `../shared/nca-engine.js` using **WebGL2** multiple render targets (4 `RGBA16F` textures holding 16 float16 channels per cell). Executes 3×3 Identity + Sobel perception (48 inputs) into a per-cell `48 → 128 (ReLU) → 16` MLP with 50% stochastic update masking and alive-cell masking (`alpha > 0.1`), loading 10 pre-trained weights from `../shared/nca-models/`.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css` plus `../shared/nca-engine.js` and `../shared/nca-models/`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/nca-baseline/`

## Explore More

- **More in Artificial Life:** [Living Petri Dish (NCA Lab)](../nca-lab/) · [Particle Life](../particle-life/) · [Cyclic Microbes](../cyclic-ecosystem/) · [Langton's Ant](../langtons-ant/)
- **Gallery:** [Back to all 36 simulations](../README.md)
