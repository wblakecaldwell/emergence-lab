# Physarum Slime Mold

> **Brainless vascular engineering** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/slime-mold/)** · [All Simulations](../README.md)

![Physarum Slime Mold simulation preview](../previews/slime-mold.gif)

## What You're Seeing

Physarum polycephalum is a single-celled slime mold famous for recreating real subway maps. Here, thousands of simple agents sense chemical trails ahead-left, ahead, and ahead-right, steering toward the strongest signal and depositing their own.

- **Local rule:** Sample three forward sensors, turn toward the highest trail density, step forward, and deposit pheromone.
- **Emergent behavior:** Pulsing, self-healing organic transport networks that balance efficiency with redundancy.

### Try It

Click or drag anywhere to drop glowing nutrient hubs and watch veins rewire toward them.

- **Controls:** Species preset · Sensor angle · Sensor distance · Trail decay
- **Presets / Modes:** Transit Web · Bio Coral · Cell Foam
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

*Physarum polycephalum* is an acellular slime mold capable of approximating Steiner trees and real-world transit networks without a nervous system. In Jeff Jones’s multi-agent Physarum transport model, thousands of simple particles sample a chemoattractant field with three forward sensors (left, center, right), steer toward the strongest gradient, and deposit trail—balancing transport efficiency against fault-tolerant redundancy.

### References & Further Reading

- **Wikipedia:** [Physarum polycephalum](https://en.wikipedia.org/wiki/Physarum_polycephalum)
- Tero, A. et al. (2010). *Rules for Biologically Inspired Adaptive Network Design* (Tokyo rail network experiment). Science.
- Jones, J. (2010). *Characteristics of Pattern Formation and Evolution in Approximations of Physarum Transport Networks*. Artificial Life.

## Technical Implementation

HTML5 Canvas 2D + `ImageData` in `main.js`. Runs thousands of heading-and-position agents over a continuous floating-point pheromone trail map with 3-sensor steering, Gaussian-style diffusion blur, and exponential trail decay.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/slime-mold/`

## Explore More

- **More in Swarms & Biology:** [Murmuration](../starlings/) · [Ant Colony Foraging](../ant-colony/) · [Termite Woodchips](../termite-mound/) · [Synchronizing Fireflies](../fireflies/)
- **Gallery:** [Back to all 36 simulations](../README.md)
