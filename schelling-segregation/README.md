# Schelling Segregation

> **Extreme segregation from mild preferences** — *Crowds & Society*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/schelling-segregation/)** · [All Simulations](../README.md)

![Schelling Segregation simulation preview](../previews/schelling-segregation.gif)

## What You're Seeing

Economist Thomas Schelling proved in 1971 that stark residential segregation does not require extreme intolerance. Even when every resident is perfectly happy living in a diverse neighborhood—asking only that at least ~35% of neighbors share their group—individual relocations cascade into sharp divides.

- **Local rule:** Check your 8 immediate neighbors; if fewer than your tolerance match your group, move to a random empty home.
- **Emergent behavior:** A sudden macro-scale phase transition from mixed neighborhoods into sharply segregated enclaves.

### Try It

Drag to scramble a neighborhood, or slide Tolerance in controls to see how low the tipping point really is.

- **Controls:** Tolerance threshold · Empty homes · Population groups
- **Presets / Modes:** 2 Groups · 3 Groups
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Thomas Schelling’s 1971 **dynamic model of segregation** demonstrated a striking micro-to-macro disconnect in social systems: stark macro-level residential segregation emerges even when every individual prefers diverse neighborhoods and only wants a modest minority (e.g., ~35%) of neighbors to share their group. Each move alters the neighborhood composition of both the vacated and newly occupied blocks, triggering a rapid phase-transition cascade.

### References & Further Reading

- **Wikipedia:** [Schelling's model of segregation](https://en.wikipedia.org/wiki/Schelling%27s_model_of_segregation)
- Schelling, T. C. (1971). *Dynamic models of segregation*. Journal of Mathematical Sociology.

## Technical Implementation

HTML5 Canvas 2D in `main.js` running a 2D Moore-neighborhood agent-relocation grid supporting 2 or 3 population groups, configurable tolerance threshold and vacancy fraction, and drag-to-scramble perturbation.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/schelling-segregation/`

## Explore More

- **More in Crowds & Society:** [Phantom Traffic Jams](../traffic-waves/) · [Pedestrian Lanes](../crowd-lanes/) · [Echo Chambers](../echo-chambers/)
- **Gallery:** [Back to all 36 simulations](../README.md)
