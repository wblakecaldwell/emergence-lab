# Emergence

A growing collection of interactive browser-based emergence simulations where simple local rules produce complex, planned-looking global behavior. Every simulation is self-contained HTML5 Canvas + vanilla JavaScript with zero build step.

**Try all of these live:** [blakecaldwell.net/emergence-lab](https://blakecaldwell.net/emergence-lab)

## Running Locally

Because the simulations use ES modules, serve the repository with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/` in your browser. Hover over any card on the main showcase page to play its animated GIF preview, or click to launch the full interactive simulation.

## Simulations

| | | |
| :---: | :---: | :---: |
| [![Murmuration](./previews/starlings.png)](./starlings/)<br>**Murmuration** (`starlings/`)<br>Each starling aligns only with its 7 nearest neighbors &rarr; shimmering 3D sky ribbons. | [![Arrows](./previews/arrows.png)](./arrows/)<br>**Arrows** (`arrows/`)<br>Sprout from the closest open midpoint without touching any line &rarr; elastic thermal doodle with branch pruning &amp; auto-zoom. | [![Ant Colony Foraging](./previews/ant-colony.png)](./ant-colony/)<br>**Ant Colony Foraging** (`ant-colony/`)<br>Wander, carry food home, and drop fading pheromone &rarr; optimal highways around obstacles. |
| [![Physarum Slime Mold](./previews/slime-mold.png)](./slime-mold/)<br>**Physarum Slime Mold** (`slime-mold/`)<br>Sense pheromone left/center/right and steer toward peak &rarr; self-optimizing transit networks. | [![Growing Neural CA](./previews/nca-baseline.png)](./nca-baseline/)<br>**Growing Neural CA** (`nca-baseline/`)<br>Every cell runs the same 8,320-weight neural net on its 3&times;3 neighbors &rarr; 10 creatures grow from 1px and genuinely self-heal. | [![Living Petri Dish](./previews/nca-lab.png)](./nca-lab/)<br>**Living Petri Dish (NCA Lab)** (`nca-lab/`)<br>16-channel local Neural CA in a 144&times;144 steerable dish &rarr; colonies, live DNA metamorphosis, tissue grafting, and morphogen X-ray. |
| [![Particle Life](./previews/particle-life.png)](./particle-life/)<br>**Particle Life** (`particle-life/`)<br>Color pairs follow short-range push/pull weights &rarr; swimming gliders, membranes, and organelles. | [![Termite Woodchips](./previews/termite-mound.png)](./termite-mound/)<br>**Termite Woodchips** (`termite-mound/`)<br>Pick up a chip empty-handed; drop it beside another &rarr; scattered noise condenses into mounds. | [![Turing Patterns](./previews/reaction-diffusion.png)](./reaction-diffusion/)<br>**Turing Patterns** (`reaction-diffusion/`)<br>Two chemicals diffuse and react locally &rarr; coral labyrinths, leopard spots, and dividing cells. |
| [![Synchronizing Fireflies](./previews/fireflies.png)](./fireflies/)<br>**Synchronizing Fireflies** (`fireflies/`)<br>Nudge your internal clock when a neighbor flashes &rarr; chaotic twinkling locks into unison. | [![Cyclic Microbes](./previews/cyclic-ecosystem.png)](./cyclic-ecosystem/)<br>**Cyclic Microbes** (`cyclic-ecosystem/`)<br>Three local species compete in rock-paper-scissors loops &rarr; rotating spiral galaxies. | [![Langton's Ant](./previews/langtons-ant.png)](./langtons-ant/)<br>**Langton's Ant** (`langtons-ant/`)<br>Turn right on white, left on black, flip tile, step &rarr; chaos snaps into an infinite highway. |
| [![Phantom Traffic Jams](./previews/traffic-waves.png)](./traffic-waves/)<br>**Phantom Traffic Jams** (`traffic-waves/`)<br>Accelerate when clear; brake when close &rarr; backward-traveling shockwave jams with no accidents. | [![Abelian Sandpile](./previews/sandpile.png)](./sandpile/)<br>**Abelian Sandpile** (`sandpile/`)<br>Topple 1 grain to each neighbor at height 4 &rarr; stained-glass fractal mandalas. | [![Frost & Lightning (DLA)](./previews/crystal-growth.png)](./crystal-growth/)<br>**Frost &amp; Lightning (DLA)** (`crystal-growth/`)<br>Wandering particles freeze on contact &rarr; branching frost crystals and coral. |
| [![Leaf Venation](./previews/leaf-venation.png)](./leaf-venation/)<br>**Leaf Venation** (`leaf-venation/`)<br>Growing tips branch toward local nutrient dots &rarr; lifelike botanical veins. | [![Conway's Game of Life](./previews/game-of-life.png)](./game-of-life/)<br>**Conway's Game of Life** (`game-of-life/`)<br>Survive on 2–3 neighbors, born on 3 &rarr; gliders, oscillators, and self-sustaining factories. | [![Lenia Microbes](./previews/lenia.png)](./lenia/)<br>**Lenia Microbes** (`lenia/`)<br>Continuous ring kernel &amp; smooth growth &rarr; gliding, amoeba-like digital lifeforms. |
| [![Pedestrian Lanes](./previews/crowd-lanes.png)](./crowd-lanes/)<br>**Pedestrian Lanes** (`crowd-lanes/`)<br>Walk toward goal and sidestep oncoming walkers &rarr; spontaneous two-way lanes. | [![Emergent Honeycomb](./previews/honeycomb.png)](./honeycomb/)<br>**Emergent Honeycomb** (`honeycomb/`)<br>Circular cells push equally against immediate neighbors &rarr; hexagonal beehive tessellations. | [![Foxes, Rabbits & Grass](./previews/predator-prey.png)](./predator-prey/)<br>**Foxes, Rabbits &amp; Grass** (`predator-prey/`)<br>Local grazing, hunting, and reproduction &rarr; sweeping ecological population waves. |
| [![Ising Phase Transition](./previews/ising-magnet.png)](./ising-magnet/)<br>**Ising Phase Transition** (`ising-magnet/`)<br>Spins flip based on 4 neighbors and temperature &rarr; boiling fractal domains at criticality. | | |

## Repository Layout

- `index.html` — Main showcase gallery with category filters and hover-to-animate GIF previews
- `shared/` — Shared HUD stylesheet (`demo.css`), simulation shell (`demo-shell.js`), and simulation metadata (`catalog.js`)
- `previews/` — Static PNG screenshots and animated hover GIF previews captured from each live simulation
- `scripts/capture-previews.mjs` — Zero-dependency Chrome CDP + `ffmpeg` script to regenerate PNGs and animated GIFs
- `<simulation>/` — Self-contained simulation subdirectories
