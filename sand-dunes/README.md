# Aeolian Sand Dunes

> **Sculpting deserts from hopping grains** — *Growth & Morphogenesis*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/sand-dunes/)** · [All Simulations](../README.md)

![Aeolian Sand Dunes simulation preview](../previews/sand-dunes.gif)

## What You're Seeing

Desert ripples and crescent barchan dunes form without any blueprint. Wind lifts sand grains and hops them downwind; tiny bumps cast sheltered wind shadows where grains settle, while overly steep faces avalanche down to the angle of repose.

- **Local rule:** Lift sand grains downwind by saltation length, trap them in wind shadows, and avalanche steep slopes.
- **Emergent behavior:** Self-organizing transverse ripples and migrating crescent dunes that merge and travel across the desert.

### Try It

Drag to pile up fresh sand mounds (hold Shift to carve troughs) and watch the wind reshape them.

- **Controls:** Wind strength · Sand supply · Preset
- **Presets / Modes:** Transverse Ripples · Barchan Crescents · Star Dunes
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Wind-blown (**aeolian**) sand self-organizes into ripples and dunes through **saltation** (grains hopping downwind in ballistic arcs), **wind-shadow trapping** on the lee side of crests, and **avalanching** whenever local slopes exceed the angle of repose (~32°–34°). As Werner’s minimal slab model showed, varying sand supply and wind direction shifts the same local rules between transverse ripples, crescent **barchan dunes**, and star dunes.

### References & Further Reading

- **Wikipedia:** [Dune](https://en.wikipedia.org/wiki/Dune)
- Bagnold, R. A. (1941). *The Physics of Blown Sand and Desert Dunes*.
- Werner, B. T. (1995). *Eolian dunes: Computer simulations and attractor interpretation*. Geology.

## Technical Implementation

GPU-accelerated **WebGL2** heightfield simulation in `main.js` computing downwind saltation transport, shadow-zone deposition, slope avalanching, and directional sun-shaded relief rendering in real time, with drag-to-pile and Shift-drag-to-carve sculpting.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/sand-dunes/`

## Explore More

- **More in Growth & Morphogenesis:** [Arrows](../arrows/) · [Turing Patterns](../reaction-diffusion/) · [Frost & Lightning (DLA)](../crystal-growth/) · [Leaf Venation](../leaf-venation/)
- **Gallery:** [Back to all 36 simulations](../README.md)
