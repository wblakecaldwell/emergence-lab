# Termite Woodchips

> **Architecture without a blueprint** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/termite-mound/)** · [All Simulations](../README.md)

![Termite Woodchips simulation preview](../previews/termite-mound.gif)

## What You're Seeing

Blind termites wander randomly across a field of scattered woodchips following just two reflexes. Larger piles have a higher chance of catching passing carriers, creating a positive feedback loop that sweeps scattered noise into a few tidy mounds.

- **Local rule:** If empty-handed and you hit a chip, pick it up. If carrying one and you hit another, drop it.
- **Emergent behavior:** Uniformly scattered clutter gradually condenses into sparse, seemingly planned clusters.

### Try It

Drag to scatter fresh woodchips and raise simulation speed in controls to watch mounds merge.

- **Controls:** Simulation speed · Termites
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Mitchel Resnick’s classic termite woodchip model illustrates **stigmergic self-organization** without any sense of global geometry or pile size. Because larger piles present a slightly larger cross-section to randomly wandering termites, they probabilistically capture more dropped chips and lose proportionally fewer interior chips—driving a coarsening instability analogous to Ostwald ripening.

### References & Further Reading

- **Wikipedia:** [Stigmergy](https://en.wikipedia.org/wiki/Stigmergy)
- Resnick, M. (1994). *Turtles, Termites, and Traffic Jams: Explorations in Massively Parallel Microworlds*. MIT Press.
- Grassé, P.-P. (1959). *La reconstruction du nid et les coordinations interindividuelles chez Bellicositermes natalensis*. Insectes Sociaux.

## Technical Implementation

HTML5 Canvas 2D agent-based grid simulation in `main.js` with hundreds of random-walking agents executing a two-state pick-up/drop rule over a discrete woodchip field with tunable simulation speed and population size.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/termite-mound/`

## Explore More

- **More in Swarms & Biology:** [Murmuration](../starlings/) · [Ant Colony Foraging](../ant-colony/) · [Physarum Slime Mold](../slime-mold/) · [Synchronizing Fireflies](../fireflies/)
- **Gallery:** [Back to all 36 simulations](../README.md)
