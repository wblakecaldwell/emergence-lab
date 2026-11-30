# Conway's Game of Life

> **Universal computation from two sentences** — *Artificial Life*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/game-of-life/)** · [All Simulations](../README.md)

![Conway's Game of Life simulation preview](../previews/game-of-life.gif)

## What You're Seeing

John Conway’s 1970 cellular automaton proved that remarkably rich, lifelike behavior requires almost no machinery. From just birth and survival counts on an 8-neighbor square grid arise moving spaceships, rhythmic oscillators, and even Turing-complete computers.

- **Local rule:** A live cell survives with 2 or 3 live neighbors; a dead cell is born with exactly 3.
- **Emergent behavior:** Self-propagating gliders, periodic oscillators, and factories that fire endless streams of ships.

### Try It

Drag to paint living cells, or switch between Glider Guns and primordial Soup in controls.

- **Controls:** Seed pattern · Speed
- **Presets / Modes:** Glider Guns · Random Soup · R-Pentomino
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

John Horton Conway’s 1970 cellular automaton (`B3/S23`) is the most famous example of **emergent complexity and universal computation** from minimal rules. Operating on a binary 2D Moore-neighborhood grid, its two-sentence survival/birth rule supports stable still lifes, periodic oscillators, moving spaceships (gliders), Gosper’s glider gun, and fully Turing-complete logic circuits.

### References & Further Reading

- **Wikipedia:** [Conway's Game of Life](https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life)
- Gardner, M. (1970). *Mathematical Games: The fantastic combinations of John Conway’s new solitaire game "life"*. Scientific American.
- Berlekamp, E. R., Conway, J. H., & Guy, R. K. (1982). *Winning Ways for Your Mathematical Plays*.

## Technical Implementation

HTML5 Canvas 2D in `main.js` stepping double-buffered typed-array grids with cell-age/trail shading, interactive cell painting, and classic seed presets (`Glider Guns`, `Random Soup`, `R-Pentomino`).

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/game-of-life/`

## Explore More

- **More in Artificial Life:** [Growing Neural CA](../nca-baseline/) · [Living Petri Dish (NCA Lab)](../nca-lab/) · [Particle Life](../particle-life/) · [Cyclic Microbes](../cyclic-ecosystem/)
- **Gallery:** [Back to all 36 simulations](../README.md)
