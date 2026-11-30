# Echo Chambers

> **How open-mindedness sets the tipping point** — *Crowds & Society*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/echo-chambers/)** · [All Simulations](../README.md)

![Echo Chambers simulation preview](../previews/echo-chambers.gif)

## What You're Seeing

In bounded-confidence opinion dynamics, people only listen to neighbors whose views are already within a personal tolerance window. Above a critical open-mindedness threshold, the crowd converges on consensus; slightly below it, a smooth spectrum shatters into isolated, polarized echo chambers.

- **Local rule:** When two neighbors are within opinion tolerance, nudge their views—and positions—slightly closer together.
- **Emergent behavior:** Spontaneous polarization into tightly knit, color-coded echo chambers separated by silent gaps.

### Try It

Slide Open-mindedness in controls across the tipping point, or drag to stir clusters together.

- **Controls:** Open-mindedness · Social pull · Regime presets
- **Presets / Modes:** Polarized · Consensus · Fragmented
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

**Bounded-confidence opinion dynamics** (Deffuant–Weisbuch and Hegselmann–Krause models) study how social consensus or polarization emerges from a single psychological constraint: individuals only update their views when interacting with peers whose opinions already lie within a confidence bound `ε`. Above a critical open-mindedness threshold, the population converges to consensus; below it, a smooth initial spectrum shatters into disconnected, self-reinforcing echo chambers.

### References & Further Reading

- **Wikipedia:** [Echo chamber (media)](https://en.wikipedia.org/wiki/Echo_chamber_(media))
- Deffuant, G. et al. (2000). *Mixing beliefs among interacting agents*. Advances in Complex Systems.
- Hegselmann, R. & Krause, U. (2002). *Opinion dynamics and bounded confidence: models, analysis and simulation*. JASSS.

## Technical Implementation

HTML5 Canvas 2D in `main.js` simulating agents with continuous opinion values `[0, 1]` and 2D spatial positions that co-evolve via bounded-confidence opinion averaging and homophilic spatial pull, with presets for Polarized, Consensus, and Fragmented regimes.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/echo-chambers/`

## Explore More

- **More in Crowds & Society:** [Phantom Traffic Jams](../traffic-waves/) · [Pedestrian Lanes](../crowd-lanes/) · [Schelling Segregation](../schelling-segregation/)
- **Gallery:** [Back to all 36 simulations](../README.md)
