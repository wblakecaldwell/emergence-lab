# Living Petri Dish (NCA Lab)

> **An open Neural CA petri dish** — *Artificial Life*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/nca-lab/)** · [All Simulations](../README.md)

![Living Petri Dish (NCA Lab) simulation preview](../previews/nca-lab.gif)

## What You're Seeing

This 144×144 lab runs live 16-channel Neural Cellular Automata in an open arena. Because each organism is encoded purely in local update weights, you can graft tissue between regions, rotate cells’ sense of “up,” or swap DNA mid-life.

- **Local rule:** Every pixel executes a shared local neural rule over its 3×3 patch—no global coordinates or stencil.
- **Emergent behavior:** Multi-seed colonies, living tissue grafts, rotating growth axes, and real-time metamorphosis.

### Try It

Use the bottom dock to slice, plant seeds, graft living patches, or inspect a cell’s 16 channels.

- **Controls:** Split Divider · Growth Angle · Brush / Graft Radius · Sim Speed
- **Presets / Modes:** Organism · Morphogen X-Ray · Split · Wound Waves · Plant 3-Seed Colony · Clear Walls
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Because a Neural Cellular Automaton encodes an organism’s body plan purely in local differential update rules rather than global coordinates, the resulting artificial tissue behaves like a living biological medium. Rotating the Sobel perception gradients rotates an organism’s internal compass ("up"), grafting 16-channel patches transplants live morphogen state between species, and swapping weights mid-growth induces continuous metamorphosis.

### References & Further Reading

- **Wikipedia:** [Cellular neural network](https://en.wikipedia.org/wiki/Cellular_neural_network)
- Mordvintsev, A., Randazzo, E., Niklasson, E., & Levin, M. (2020). *Growing Neural Cellular Automata*. Distill.

## Technical Implementation

Runs the shared **WebGL2** 16-channel NCA engine (`../shared/nca-engine.js`) on an open 144×144 arena with live interactive tools in `main.js` for slicing, multi-seed planting, 16-channel tissue grafting, steerable perception rotation, split-screen comparison, wound-wave visualization, and morphogen X-ray channel inspection.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css` plus `../shared/nca-engine.js` and `../shared/nca-models/`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/nca-lab/`

## Explore More

- **More in Artificial Life:** [Growing Neural CA](../nca-baseline/) · [Particle Life](../particle-life/) · [Cyclic Microbes](../cyclic-ecosystem/) · [Langton's Ant](../langtons-ant/)
- **Gallery:** [Back to all 36 simulations](../README.md)
