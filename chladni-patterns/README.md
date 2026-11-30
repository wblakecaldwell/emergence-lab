# Chladni Wave Nodes

> **Making invisible sound waves visible** — *Physics & Criticality*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/chladni-patterns/)** · [All Simulations](../README.md)

![Chladni Wave Nodes simulation preview](../previews/chladni-patterns.gif)

## What You're Seeing

Sprinkle fine sand on a vibrating metal plate and it seems to arrange itself into sacred geometry. No grain knows the whole shape—each grain simply bounces randomly wherever the plate is moving and comes to rest wherever standing waves cancel out to zero.

- **Local rule:** Jitter each sand grain randomly in proportion to local standing-wave amplitude; stay still on nodal lines.
- **Emergent behavior:** Chaotic dust snaps into crisp, symmetrical geometric mandalas defined purely by acoustic resonances.

### Try It

Switch resonance presets in controls to shake the sand into a new symmetry, or drag to scatter grains.

- **Controls:** Harmonic mode n · Harmonic mode m · Vibration amplitude · Resonance presets
- **Presets / Modes:** Classic 3:5 · Star 2:7 · Lattice 4:7 · Mandala 5:8
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

First systematically cataloged by Ernst Chladni in 1787, **Chladni figures** make acoustic **standing waves** on a vibrating 2D plate visible. For a square plate driven at harmonic mode `(n, m)`, the standing-wave amplitude follows `A(x, y) ∝ cos(nπx)cos(mπy) ± cos(mπx)cos(nπy)`. Sand grains experience random vertical kicks proportional to `|A(x, y)|` and drift until they settle along the quiet **nodal lines** where `A(x, y) = 0`.

### References & Further Reading

- **Wikipedia:** [Ernst Chladni § Chladni figures](https://en.wikipedia.org/wiki/Ernst_Chladni#Chladni_figures)
- Chladni, E. F. F. (1787). *Entdeckungen über die Theorie des Klanges* (Discoveries in the Theory of Sound).

## Technical Implementation

HTML5 Canvas 2D + `ImageData` in `main.js` updating thousands of sand grains with stochastic jitter scaled by the analytic `(n, m)` standing-wave amplitude field, plus resonance presets (`Classic 3:5`, `Star 2:7`, `Lattice 4:7`, `Mandala 5:8`).

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/chladni-patterns/`

## Explore More

- **More in Physics & Criticality:** [Abelian Sandpile](../sandpile/) · [Ising Phase Transition](../ising-magnet/) · [Forest Fire (SOC)](../forest-fire/)
- **Gallery:** [Back to all 36 simulations](../README.md)
