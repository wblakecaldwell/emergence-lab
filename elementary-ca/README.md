# Elementary Automata

> **256 universes hidden in 8 bits** — *Artificial Life*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/elementary-ca/)** · [All Simulations](../README.md)

![Elementary Automata simulation preview](../previews/elementary-ca.gif)

## What You're Seeing

In a 1D Elementary Cellular Automaton, each pixel in the next row depends only on the 3 pixels directly above it—leaving just 8 possible local patterns and 256 total rules. Yet inside that tiny space live Sierpinski fractals (Rule 90), cryptographic randomness (Rule 30), and universal computation (Rule 110).

- **Local rule:** Read the 3 pixels directly above each cell and look up its next 0/1 state in an 8-bit rule table.
- **Emergent behavior:** Infinite fractals, unpredictable chaos, traffic jams, and interacting gliders capable of Turing-complete logic.

### Try It

Click or drag to inject seeds along the live row, or flip individual bits of the 8-bit rule in controls.

- **Controls:** Classic rules · Initial seed · Scroll speed · 8-bit rule table
- **Presets / Modes:** 110 · Turing · 30 · Chaos · 90 · Sierpinski · 184 · Traffic · 73 · Walls · Single Pixel · Random Soup
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Studied systematically by Stephen Wolfram in the 1980s, **Elementary Cellular Automata (ECAs)** are 1D binary automata where each cell’s next state depends only on itself and its two immediate neighbors (`2³ = 8` neighborhoods → `2⁸ = 256` possible rules). Despite this minimal rule space, ECAs span all four Wolfram complexity classes: **Rule 90** generates Pascal’s/Sierpinski fractals, **Rule 30** produces chaotic pseudorandomness, **Rule 184** models 1D traffic flow, and **Rule 110** was proved Turing-complete by Matthew Cook.

### References & Further Reading

- **Wikipedia:** [Elementary cellular automaton](https://en.wikipedia.org/wiki/Elementary_cellular_automaton)
- Wolfram, S. (1983). *Statistical mechanics of cellular automata*. Reviews of Modern Physics.
- Cook, M. (2004). *Universality in Elementary Cellular Automata*. Complex Systems.

## Technical Implementation

HTML5 Canvas 2D + `ImageData` in `main.js` rendering scrolling spacetime diagrams from an interactive 8-bit rule lookup table, with classic rule presets (`110`, `30`, `90`, `184`), bit-flipping UI, and click/drag live-row seed injection.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/elementary-ca/`

## Explore More

- **More in Artificial Life:** [Growing Neural CA](../nca-baseline/) · [Living Petri Dish (NCA Lab)](../nca-lab/) · [Particle Life](../particle-life/) · [Cyclic Microbes](../cyclic-ecosystem/)
- **Gallery:** [Back to all 36 simulations](../README.md)
