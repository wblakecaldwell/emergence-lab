# Rolling Swarm

> **Outrunning your own top speed** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/rolling-swarm/)** · [All Simulations](../README.md)

![Rolling Swarm simulation preview](../previews/rolling-swarm.gif)

## What You're Seeing

Fungus gnat larvae migrate in dense, writhing piles that roll across the forest floor at nearly twice the top speed of a single larva. Each individual only crawls at its normal pace—but larvae on top walk across the moving backs below them like passengers on an airport moving walkway.

- **Local rule:** Crawl forward at one fixed speed relative to whatever is beneath you; drop at the front and climb back on at the rear.
- **Emergent behavior:** Velocity stacking turns a pile of slow crawlers into a living tank tread that laps a solo racer.

### Try It

Click or drag above the swarm to drop extra larvae onto the stack and watch the speed multiplier climb.

- **Controls:** Swarm size · Individual crawl speed
- **Presets / Modes:** Rolling Mound · Long Column · Show Solo Racer
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Dark-winged fungus gnat larvae (*Sciaridae*) migrate across forest floors in multi-layered **rolling swarms** that travel up to ~1.5–2× faster than an individual larva’s maximum crawling speed. Because larvae on top crawl forward across the moving backs of larvae underneath—like passengers walking on a moving walkway—their velocities stack while bottom larvae emerge at the rear and climb back onto the rolling tread.

### References & Further Reading

- **Wikipedia:** [Collective animal behavior](https://en.wikipedia.org/wiki/Collective_animal_behavior)
- Shishkov, O., Hu, M., Johnson, C., & Hu, D. L. (2019). *Collective motion of fungus gnat larvae*. Integrative and Comparative Biology.

## Technical Implementation

HTML5 Canvas 2D in `main.js` simulating a 2D side-view stacked particle/capsule swarm with substrate-relative crawling velocity, gravity/stacking physics, an optional solo racer benchmark, and click-to-drop larvae.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/rolling-swarm/`

## Explore More

- **More in Swarms & Biology:** [Murmuration](../starlings/) · [Ant Colony Foraging](../ant-colony/) · [Physarum Slime Mold](../slime-mold/) · [Termite Woodchips](../termite-mound/)
- **Gallery:** [Back to all 36 simulations](../README.md)
