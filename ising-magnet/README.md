# Ising Phase Transition

> **Boiling fractals at the critical point** — *Physics & Criticality*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/ising-magnet/)** · [All Simulations](../README.md)

![Ising Phase Transition simulation preview](../previews/ising-magnet.gif)

## What You're Seeing

A classic model of magnetism: each tiny atomic spin prefers to align with its 4 neighbors, while thermal agitation tries to flip it randomly. At low temperature spins freeze into solid domains; at high temperature they melt into noise; right at T = 2.27, fractal islands boil at every scale.

- **Local rule:** Flip a spin if it lowers local neighbor energy, or probabilistically according to temperature T.
- **Emergent behavior:** A sharp phase transition where scale-free, self-similar magnetic domains appear at criticality.

### Try It

Drag to flip magnetic regions, and slide Temperature across 2.27 in controls to cross the transition.

- **Controls:** Temperature (T)
- **Presets / Modes:** Frozen (1.65) · Critical (2.27) · Hot (3.30)
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

The 2D **Ising model** (solved exactly by Lars Onsager in 1944) is the canonical model of **second-order phase transitions** and critical phenomena. Spins `s_i ∈ {-1, +1}` interact ferromagnetically with their 4 nearest neighbors (`H = -J Σ s_i s_j`). Below the critical temperature `T_c = 2 / ln(1 + √2) ≈ 2.269`, spontaneous magnetization orders the lattice; above `T_c`, entropy dominates; right at `T_c`, correlation length diverges and fractal spin domains fluctuate across all scales.

### References & Further Reading

- **Wikipedia:** [Ising model](https://en.wikipedia.org/wiki/Ising_model)
- Ising, E. (1925). *Beitrag zur Theorie des Ferromagnetismus*. Zeitschrift für Physik.
- Onsager, L. (1944). *Crystal Statistics. I. A Two-Dimensional Model with an Order-Disorder Transition*. Physical Review.

## Technical Implementation

HTML5 Canvas 2D + `ImageData` in `main.js` executing Metropolis–Hastings single-spin-flip Monte Carlo sweeps over an `Int8Array` lattice with precomputed Boltzmann acceptance weights and presets for Frozen (`1.65`), Critical (`2.27`), and Hot (`3.30`).

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/ising-magnet/`

## Explore More

- **More in Physics & Criticality:** [Abelian Sandpile](../sandpile/) · [Forest Fire (SOC)](../forest-fire/) · [Chladni Wave Nodes](../chladni-patterns/)
- **Gallery:** [Back to all 36 simulations](../README.md)
