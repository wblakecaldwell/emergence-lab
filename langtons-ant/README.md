# Langton's Ant

> **Order snapping out of 10,000 steps of chaos** — *Artificial Life*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/langtons-ant/)** · [All Simulations](../README.md)

![Langton's Ant simulation preview](../previews/langtons-ant.gif)

## What You're Seeing

Langton’s Ant is a tiny Turing machine walking on a grid of colored tiles. For roughly 10,000 steps it scribbles what looks like pure, unpredictable noise—and then, with no change to its rule, suddenly locks into a repeating 104-step diagonal highway forever.

- **Local rule:** Read the tile beneath you: turn right on light, left on dark, flip the tile color, and step forward.
- **Emergent behavior:** Apparent randomness abruptly crystallizes into an infinite, self-building geometric highway.

### Try It

Click anywhere to drop additional ants and watch their trails collide and tangle.

- **Controls:** Turmite rule · Steps per frame
- **Presets / Modes:** Classic RL · Crystal LLRR · Chaos RLR · Triangle
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Invented by Chris Langton in 1986, Langton’s Ant is a two-dimensional **Turing machine** (and simplest "turmite") with just two colors and two turn rules. Despite complete determinism, it undergoes three distinct phases: brief symmetry, roughly 10,000 steps of seemingly erratic chaos, and an abrupt transition into a periodic 104-step diagonal "highway" that extends infinitely. Generalized multi-color rules (e.g., `LLRR`, `RLR`) yield growing crystals and persistent chaos.

### References & Further Reading

- **Wikipedia:** [Langton's ant](https://en.wikipedia.org/wiki/Langton%27s_ant)
- Langton, C. G. (1986). *Studying artificial life with cellular automata*. Physica D.
- Gale, D., Propp, J., Sutherland, S., & Troubetzkoy, S. (1995). *Further Travels with My Ant*. Mathematical Intelligencer.

## Technical Implementation

HTML5 Canvas 2D in `main.js` maintaining a discrete tile-state grid and a list of active ants, running configurable multi-step batches per animation frame with rule-string presets (`RL`, `LLRR`, `RLR`, Triangle).

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/langtons-ant/`

## Explore More

- **More in Artificial Life:** [Growing Neural CA](../nca-baseline/) · [Living Petri Dish (NCA Lab)](../nca-lab/) · [Particle Life](../particle-life/) · [Cyclic Microbes](../cyclic-ecosystem/)
- **Gallery:** [Back to all 36 simulations](../README.md)
