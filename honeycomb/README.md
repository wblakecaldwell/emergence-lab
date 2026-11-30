# Emergent Honeycomb

> **Hexagons built from circles** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/honeycomb/)** · [All Simulations](../README.md)

![Emergent Honeycomb simulation preview](../previews/honeycomb.gif)

## What You're Seeing

Honeybees don’t actually measure 120° angles—they sculpt warm, cylindrical wax tubes. As the softened wax yields and neighboring circular cells press equally against one another, physics automatically relaxes the packing into the most material-efficient shape: hexagons.

- **Local rule:** Each circular cell repels overlapping neighbors equally while gently pulled together by surface tension.
- **Emergent behavior:** Near-perfect hexagonal beehive tessellations emerging purely from equal local pressure.

### Try It

Drag through the hive to deform cells, or click to inject a new cell and watch hexagons re-pack.

- **Controls:** Cell count · Wax softness (hex blend)
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

The **Honeycomb Theorem** (proved by Thomas Hales in 1999) establishes that a regular hexagonal grid minimizes total perimeter for dividing a plane into equal-area regions. Biophysical studies show honeybees initially build circular wax cylinders; warmed by hive heat, surface tension and isotropic neighbor pressure relax the packed circles into near-perfect 120° hexagonal cells.

### References & Further Reading

- **Wikipedia:** [Honeycomb theorem](https://en.wikipedia.org/wiki/Honeycomb_theorem)
- Hales, T. C. (2001). *The Honeycomb Conjecture*. Discrete & Computational Geometry.
- Karihaloo, B. L., Zhang, K., & Wang, J. (2013). *Honeybee combs: how the circular cells transform into rounded hexagons*. J. R. Soc. Interface.

## Technical Implementation

HTML5 Canvas 2D in `main.js` running iterative circle-packing relaxation with pairwise overlap repulsion, gentle cohesion, and Voronoi/rounded-polygon wall rendering controlled by the Wax Softness slider.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/honeycomb/`

## Explore More

- **More in Swarms & Biology:** [Murmuration](../starlings/) · [Ant Colony Foraging](../ant-colony/) · [Physarum Slime Mold](../slime-mold/) · [Termite Woodchips](../termite-mound/)
- **Gallery:** [Back to all 36 simulations](../README.md)
