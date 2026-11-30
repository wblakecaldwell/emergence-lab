# Differential Growth

> **How soft biological tissue folds itself** — *Growth & Morphogenesis*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/differential-growth/)** · [All Simulations](../README.md)

![Differential Growth simulation preview](../previews/differential-growth.gif)

## What You're Seeing

Ruffled kale leaves, creeping lichen, kelp blades, and the folding cerebral cortex all grow faster along their elastic outer margin than the space around them can comfortably hold. By simply splitting stretched edges while keeping non-adjacent nodes from colliding, a plain circle spontaneously buckles into intricate organic folds.

- **Local rule:** Pull toward immediate loop neighbors, repel nearby non-neighbors, and insert a new node whenever an edge stretches.
- **Emergent behavior:** Self-avoiding labyrinthine folds resembling ruffled leaves, lichen thalli, and brain-cortex gyrification.

### Try It

Click empty space to plant a new growing loop, or drag across folds to gently push the membrane.

- **Controls:** Repulsion radius · Growth speed · Preset
- **Presets / Modes:** Lichen Ring · Multi-Seed · Constricted
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

**Differential growth** occurs when a biological surface or boundary grows faster than its surrounding geometry can accommodate without buckling. In leaves, marine algae, lichen thalli, and the folding mammalian cerebral cortex (**gyrification**), elastic tension along the margin combined with self-avoidance produces intricate, non-intersecting labyrinthine folds.

### References & Further Reading

- **Wikipedia:** [Pattern formation](https://en.wikipedia.org/wiki/Pattern_formation)
- Liang, H. & Mahadevan, L. (2009). *The shape of a long leaf*. PNAS.
- Tallinen, T. et al. (2016). *On the growth and form of cortical convolutions*. Nature Physics.

## Technical Implementation

HTML5 Canvas 2D in `main.js` maintaining closed polylines of nodes with spring attraction to immediate loop neighbors, spatial-hash-accelerated repulsion from non-neighbors, and adaptive edge subdivision whenever segments stretch beyond threshold.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/differential-growth/`

## Explore More

- **More in Growth & Morphogenesis:** [Arrows](../arrows/) · [Turing Patterns](../reaction-diffusion/) · [Frost & Lightning (DLA)](../crystal-growth/) · [Leaf Venation](../leaf-venation/)
- **Gallery:** [Back to all 36 simulations](../README.md)
