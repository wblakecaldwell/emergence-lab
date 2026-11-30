# Synchronizing Fireflies

> **Spontaneous unison in the dark** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/fireflies/)** · [All Simulations](../README.md)

![Synchronizing Fireflies simulation preview](../previews/fireflies.gif)

## What You're Seeing

Southeast Asian fireflies can flash in breathtaking unison across entire riverbanks without a conductor. Each firefly here ticks on its own internal phase clock; whenever a nearby neighbor flashes, it nudges its own clock slightly forward.

- **Local rule:** Advance your internal clock steadily; when a neighbor within vision radius flashes, jump ahead slightly.
- **Emergent behavior:** Traveling waves of bioluminescence that gradually lock the entire meadow into a single heartbeat.

### Try It

Drag through the meadow to scramble local clocks and watch synchronization waves sweep back.

- **Controls:** Vision radius · Nudge strength · Fireflies
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Synchronous flashing in Southeast Asian fireflies (*Pteroptyx malaccae*) is a textbook example of **coupled phase oscillators**. Modeled mathematically by the Mirollo–Strogatz pulse-coupled oscillator framework and the Kuramoto model, each oscillator advances at its natural frequency and experiences a small phase advance when neighbors fire—producing traveling phase waves that spontaneously lock into global synchrony.

### References & Further Reading

- **Wikipedia:** [Kuramoto model](https://en.wikipedia.org/wiki/Kuramoto_model)
- Mirollo, R. E. & Strogatz, S. H. (1990). *Synchronization of Pulse-Coupled Biological Oscillators*. SIAM J. Appl. Math.
- Kuramoto, Y. (1975). *Self-entrainment of a population of coupled non-linear oscillators*.

## Technical Implementation

HTML5 Canvas 2D in `main.js`. Each firefly stores position, velocity, and phase `[0, 1)`; upon crossing threshold it emits a glow pulse and nudges the phase of all neighbors within the configurable vision radius.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/fireflies/`

## Explore More

- **More in Swarms & Biology:** [Murmuration](../starlings/) · [Ant Colony Foraging](../ant-colony/) · [Physarum Slime Mold](../slime-mold/) · [Termite Woodchips](../termite-mound/)
- **Gallery:** [Back to all 36 simulations](../README.md)
