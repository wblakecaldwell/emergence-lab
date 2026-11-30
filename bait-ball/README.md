# Bait Ball & Predator

> **Living whirlpools under predator attack** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/bait-ball/)** · [All Simulations](../README.md)

![Bait Ball & Predator simulation preview](../previews/bait-ball.gif)

## What You're Seeing

When oceanic predators ambush a school of sardines, the fish don’t scatter randomly—they tighten into a dazzling, swirling bait ball. Each fish aligns with immediate neighbors while executing a sharp flash-expansion away from any predator in view, splitting the school into twin fountains that re-fuse behind it.

- **Local rule:** Align and cohere with nearby sardines, and burst laterally away from any predator entering your vision cone.
- **Emergent behavior:** Shimmering toroidal bait balls, flash-expansion shockwaves, and coordinated fountain evasion maneuvers.

### Try It

Move or drag your pointer through the school to hunt like a predator, or click to trigger a flash-burst.

- **Controls:** Predators · School cohesion · Panic radius
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Pelagic schooling fish such as sardines form defensive **bait balls**—dense rotating toroids—when confronted by fast predators. Through local alignment, cohesion, and rapid **flash-expansion** away from a lunging threat, the school splits symmetrically into a **fountain effect** that curves around the predator’s flanks and re-fuses behind it, exploiting the **confusion effect** to reduce individual capture risk.

### References & Further Reading

- **Wikipedia:** [Bait ball](https://en.wikipedia.org/wiki/Bait_ball)
- Couzin, I. D. et al. (2002). *Collective memory and spatial sorting in animal groups*. Journal of Theoretical Biology.
- Pitcher, T. J. & Parrish, J. K. (1993). *Functions of shoaling behaviour in teleosts*.

## Technical Implementation

HTML5 Canvas 2D in `main.js` simulating schooling fish with local alignment/cohesion/separation zones, predator vision-cone panic evasion, autonomous predators, and pointer-driven hunting/flash-burst interaction.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/bait-ball/`

## Explore More

- **More in Swarms & Biology:** [Murmuration](../starlings/) · [Ant Colony Foraging](../ant-colony/) · [Physarum Slime Mold](../slime-mold/) · [Termite Woodchips](../termite-mound/)
- **Gallery:** [Back to all 36 simulations](../README.md)
