# Leaf Venation

> **How leaves weave their vascular network** — *Growth & Morphogenesis*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/leaf-venation/)** · [All Simulations](../README.md)

![Leaf Venation simulation preview](../previews/leaf-venation.gif)

## What You're Seeing

Botanical veins grow via space colonization: scattered hormone (auxin) droplets attract the single nearest vein tip within range. Tips grow toward the average pull of nearby droplets and consume them on arrival, naturally branching to nourish the whole blade.

- **Local rule:** Each nutrient dot pulls on its closest vein node; tips extend along the average local pull vector.
- **Emergent behavior:** Lifelike botanical venation and recursive vascular trees with realistic branching angles.

### Try It

Drag across the canvas to sprinkle fresh nutrient buds and guide new veins wherever you like.

- **Controls:** Silhouette
- **Presets / Modes:** Leaf · Canopy · Radial
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Botanical venation networks develop via canalized **auxin** hormone transport, approximated computationally by the **space colonization algorithm** (Runions et al., 2005). Auxin sources scattered throughout the growing blade attract the single closest vein node within their radius of influence; vein tips extend along the normalized average pull vector and consume sources upon arrival, producing hierarchical branching trees.

### References & Further Reading

- **Wikipedia:** [Leaf § Venation](https://en.wikipedia.org/wiki/Leaf#Venation)
- Runions, A. et al. (2005). *Modeling and Visualization of Leaf Venation Patterns*. ACM SIGGRAPH.

## Technical Implementation

HTML5 Canvas 2D in `main.js` implementing the iterative space colonization algorithm with silhouette masks (`Leaf`, `Canopy`, `Radial`), dynamic vein thickness accumulation (Murray’s law-style tapering), and interactive nutrient sprinkling.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/leaf-venation/`

## Explore More

- **More in Growth & Morphogenesis:** [Arrows](../arrows/) · [Turing Patterns](../reaction-diffusion/) · [Frost & Lightning (DLA)](../crystal-growth/) · [Differential Growth](../differential-growth/)
- **Gallery:** [Back to all 36 simulations](../README.md)
