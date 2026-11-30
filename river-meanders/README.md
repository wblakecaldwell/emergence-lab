# River Meanders

> **Why rivers never stay straight** — *Growth & Morphogenesis*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/river-meanders/)** · [All Simulations](../README.md)

![River Meanders simulation preview](../previews/river-meanders.gif)

## What You're Seeing

Even a nearly straight river amplifies tiny disturbances: water moves faster along the outside of a slight bend—eroding the outer bank—and slower along the inside, depositing silt. Over time loops swing wider until they pinch off completely, leaving behind crescent oxbow lakes.

- **Local rule:** Shift each bend outward proportionally to local and slightly upstream curvature; pinch off loops that touch.
- **Emergent behavior:** Sweeping, self-similar S-curve meanders, scroll-bar floodplain scars, and isolated oxbow lakes.

### Try It

Click to drop a hard bedrock boulder in the river’s path, or drag the channel to bend it.

- **Controls:** Erosion rate · Channel width · Flow speed
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Alluvial rivers are linearly unstable to small bends: centrifugal secondary flow (**helical flow**) pushes faster water toward the outer cut bank—accelerating erosion—while slower water along the inner point bar deposits sediment. Over decades, bends grow laterally and migrate downstream until adjacent loops intersect and cut off, stranding crescent **oxbow lakes** and leaving scroll-bar floodplain scars.

### References & Further Reading

- **Wikipedia:** [Meander](https://en.wikipedia.org/wiki/Meander)
- Ikeda, S., Parker, G., & Sawai, K. (1981). *Bend theory of river meanders. Part 1. Linear development*. Journal of Fluid Mechanics.
- Howard, A. D. & Knutson, T. R. (1984). *Sufficient conditions for river meandering: A simulation approach*. Water Resources Research.

## Technical Implementation

HTML5 Canvas 2D in `main.js` evolving a resampled centerline curve via curvature-weighted bank migration (combining local and upstream curvature), self-intersection detection for oxbow cutoffs, floodplain scar rendering, and clickable bedrock boulders.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/river-meanders/`

## Explore More

- **More in Growth & Morphogenesis:** [Arrows](../arrows/) · [Turing Patterns](../reaction-diffusion/) · [Frost & Lightning (DLA)](../crystal-growth/) · [Leaf Venation](../leaf-venation/)
- **Gallery:** [Back to all 36 simulations](../README.md)
