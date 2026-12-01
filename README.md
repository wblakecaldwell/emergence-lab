# Emergence

A growing collection of interactive browser-based emergence simulations where simple local rules produce complex, self-organized global order. Every simulation is self-contained HTML5 Canvas + vanilla JavaScript with zero build step.

**Try all of these live:** [blakecaldwell.net/emergence-lab](https://blakecaldwell.net/emergence-lab)

## Running Locally

Because the simulations use ES modules, serve the repository with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/` in your browser. Hover over any card on the main showcase page to play its animated GIF preview, or click to launch the full interactive simulation.

## Simulations

### Swarms & Biology

*No leader and no map — yet flocks, colonies, and huddles move, hunt, and build as one.*

| | | |
| :---: | :---: | :---: |
| [![Murmuration](./previews/starlings.png)](./starlings/)<br>**[Murmuration](./starlings/)** · [live](https://blakecaldwell.net/emergence-lab/starlings/)<br>Each starling aligns only with its 7 nearest neighbors &rarr; shimmering 3D sky ribbons. | [![Ant Colony Foraging](./previews/ant-colony.png)](./ant-colony/)<br>**[Ant Colony Foraging](./ant-colony/)** · [live](https://blakecaldwell.net/emergence-lab/ant-colony/)<br>Wander, carry food home, and drop fading pheromone &rarr; optimal highways around obstacles. | [![Physarum Slime Mold](./previews/slime-mold.png)](./slime-mold/)<br>**[Physarum Slime Mold](./slime-mold/)** · [live](https://blakecaldwell.net/emergence-lab/slime-mold/)<br>Sense pheromone left/center/right and steer toward peak &rarr; self-optimizing transit networks. |
| [![Termite Woodchips](./previews/termite-mound.png)](./termite-mound/)<br>**[Termite Woodchips](./termite-mound/)** · [live](https://blakecaldwell.net/emergence-lab/termite-mound/)<br>Pick up a chip empty-handed; drop it beside another &rarr; scattered noise condenses into mounds. | [![Synchronizing Fireflies](./previews/fireflies.png)](./fireflies/)<br>**[Synchronizing Fireflies](./fireflies/)** · [live](https://blakecaldwell.net/emergence-lab/fireflies/)<br>Nudge your internal clock when a neighbor flashes &rarr; chaotic twinkling locks into unison. | [![Emergent Honeycomb](./previews/honeycomb.png)](./honeycomb/)<br>**[Emergent Honeycomb](./honeycomb/)** · [live](https://blakecaldwell.net/emergence-lab/honeycomb/)<br>Circular cells push equally against immediate neighbors &rarr; hexagonal beehive tessellations. |
| [![Foxes, Rabbits & Grass](./previews/predator-prey.png)](./predator-prey/)<br>**[Foxes, Rabbits &amp; Grass](./predator-prey/)** · [live](https://blakecaldwell.net/emergence-lab/predator-prey/)<br>Local grazing, hunting, and reproduction &rarr; sweeping ecological population waves. | [![Emperor Penguin Huddle](./previews/penguin-huddle.png)](./penguin-huddle/)<br>**[Emperor Penguin Huddle](./penguin-huddle/)** · [live](https://blakecaldwell.net/emergence-lab/penguin-huddle/)<br>Cold windward penguins shuffle to the sheltered back &rarr; a tight huddle flowing like a fluid. | [![Bacterial Chemotaxis](./previews/chemotaxis.png)](./chemotaxis/)<br>**[Bacterial Chemotaxis](./chemotaxis/)** · [live](https://blakecaldwell.net/emergence-lab/chemotaxis/)<br>Swim straight; tumble less when food is rising &rarr; blind walkers swarm onto invisible sugar peaks. |
| [![Bait Ball & Predator](./previews/bait-ball.png)](./bait-ball/)<br>**[Bait Ball &amp; Predator](./bait-ball/)** · [live](https://blakecaldwell.net/emergence-lab/bait-ball/)<br>Align with fish and flash-evade predators in view &rarr; swirling bait balls and twin-fountain splits. | [![Rolling Swarm](./previews/rolling-swarm.png)](./rolling-swarm/)<br>**[Rolling Swarm](./rolling-swarm/)** · [live](https://blakecaldwell.net/emergence-lab/rolling-swarm/)<br>Crawl at one speed relative to whatever is beneath you &rarr; stacked larvae roll at nearly 2&times; solo speed. | |

### Growth & Morphogenesis

*Simple local pushes, diffusion, and erosion that sculpt lichen, rivers, snowflakes, and dunes.*

| | | |
| :---: | :---: | :---: |
| [![Arrows](./previews/arrows.png)](./arrows/)<br>**[Arrows](./arrows/)** · [live](https://blakecaldwell.net/emergence-lab/arrows/)<br>Sprout from the closest open midpoint without touching any line &rarr; elastic thermal doodle with branch pruning &amp; auto-zoom. | [![Turing Patterns](./previews/reaction-diffusion.png)](./reaction-diffusion/)<br>**[Turing Patterns](./reaction-diffusion/)** · [live](https://blakecaldwell.net/emergence-lab/reaction-diffusion/)<br>Two chemicals diffuse and react locally &rarr; coral labyrinths, leopard spots, and dividing cells. | [![Frost & Lightning (DLA)](./previews/crystal-growth.png)](./crystal-growth/)<br>**[Frost &amp; Lightning (DLA)](./crystal-growth/)** · [live](https://blakecaldwell.net/emergence-lab/crystal-growth/)<br>Wandering particles freeze on contact &rarr; branching frost crystals and coral. |
| [![Leaf Venation](./previews/leaf-venation.png)](./leaf-venation/)<br>**[Leaf Venation](./leaf-venation/)** · [live](https://blakecaldwell.net/emergence-lab/leaf-venation/)<br>Growing tips branch toward local nutrient dots &rarr; lifelike botanical veins. | [![Differential Growth](./previews/differential-growth.png)](./differential-growth/)<br>**[Differential Growth](./differential-growth/)** · [live](https://blakecaldwell.net/emergence-lab/differential-growth/)<br>Loop nodes attract neighbors, repel others, and split &rarr; ruffled leaves, lichen, and cortex folds. | [![River Meanders](./previews/river-meanders.png)](./river-meanders/)<br>**[River Meanders](./river-meanders/)** · [live](https://blakecaldwell.net/emergence-lab/river-meanders/)<br>Outer bends erode faster while inner banks deposit silt &rarr; sweeping S-curves and oxbow lakes. |
| [![Dendritic Snowflakes](./previews/snowflake-growth.png)](./snowflake-growth/)<br>**[Dendritic Snowflakes](./snowflake-growth/)** · [live](https://blakecaldwell.net/emergence-lab/snowflake-growth/)<br>Water vapor diffuses on a hex grid and freezes on ice &rarr; six-fold stellar dendrites and frost stars. | [![Aeolian Sand Dunes](./previews/sand-dunes.png)](./sand-dunes/)<br>**[Aeolian Sand Dunes](./sand-dunes/)** · [live](https://blakecaldwell.net/emergence-lab/sand-dunes/)<br>Wind hops sand downwind into sheltered shadows &rarr; migrating ripples and barchan crescents. | |

### Artificial Life

*Minimal rules and tiny neural nets that spontaneously breed gliders, personalities, and living cells.*

| | | |
| :---: | :---: | :---: |
| [![Growing Neural CA](./previews/nca-baseline.png)](./nca-baseline/)<br>**[Growing Neural CA](./nca-baseline/)** · [live](https://blakecaldwell.net/emergence-lab/nca-baseline/)<br>Every cell runs the same 8,320-weight neural net on its 3&times;3 neighbors &rarr; 10 creatures grow from 1px and genuinely self-heal. | [![Living Petri Dish](./previews/nca-lab.png)](./nca-lab/)<br>**[Living Petri Dish (NCA Lab)](./nca-lab/)** · [live](https://blakecaldwell.net/emergence-lab/nca-lab/)<br>16-channel local Neural CA in a 144&times;144 steerable dish &rarr; colonies, live DNA metamorphosis, tissue grafting, and morphogen X-ray. | [![Particle Life](./previews/particle-life.png)](./particle-life/)<br>**[Particle Life](./particle-life/)** · [live](https://blakecaldwell.net/emergence-lab/particle-life/)<br>Color pairs follow short-range push/pull weights &rarr; swimming gliders, membranes, and organelles. |
| [![Cyclic Microbes](./previews/cyclic-ecosystem.png)](./cyclic-ecosystem/)<br>**[Cyclic Microbes](./cyclic-ecosystem/)** · [live](https://blakecaldwell.net/emergence-lab/cyclic-ecosystem/)<br>Three local species compete in rock-paper-scissors loops &rarr; rotating spiral galaxies. | [![Langton's Ant](./previews/langtons-ant.png)](./langtons-ant/)<br>**[Langton's Ant](./langtons-ant/)** · [live](https://blakecaldwell.net/emergence-lab/langtons-ant/)<br>Turn right on white, left on black, flip tile, step &rarr; chaos snaps into an infinite highway. | [![Conway's Game of Life](./previews/game-of-life.png)](./game-of-life/)<br>**[Conway's Game of Life](./game-of-life/)** · [live](https://blakecaldwell.net/emergence-lab/game-of-life/)<br>Survive on 2–3 neighbors, born on 3 &rarr; gliders, oscillators, and self-sustaining factories. |
| [![Lenia Microbes](./previews/lenia.png)](./lenia/)<br>**[Lenia Microbes](./lenia/)** · [live](https://blakecaldwell.net/emergence-lab/lenia/)<br>Continuous ring kernel &amp; smooth growth &rarr; gliding, amoeba-like digital lifeforms. | [![Braitenberg Vehicles](./previews/braitenberg-vehicles.png)](./braitenberg-vehicles/)<br>**[Braitenberg Vehicles](./braitenberg-vehicles/)** · [live](https://blakecaldwell.net/emergence-lab/braitenberg-vehicles/)<br>Wire two light sensors directly to two wheels &rarr; buggies appear to feel fear, love, and aggression. | [![Elementary Automata](./previews/elementary-ca.png)](./elementary-ca/)<br>**[Elementary Automata](./elementary-ca/)** · [live](https://blakecaldwell.net/emergence-lab/elementary-ca/)<br>Each 1D pixel updates from 3 pixels above &rarr; fractals, chaos, and Turing-complete gliders. |

### Crowds & Society

*Phantom traffic jams, spontaneous pedestrian lanes, segregation, and polarized echo chambers.*

| | | |
| :---: | :---: | :---: |
| [![Phantom Traffic Jams](./previews/traffic-waves.png)](./traffic-waves/)<br>**[Phantom Traffic Jams](./traffic-waves/)** · [live](https://blakecaldwell.net/emergence-lab/traffic-waves/)<br>Accelerate when clear; brake when close &rarr; backward-traveling shockwave jams with no accidents. | [![Pedestrian Lanes](./previews/crowd-lanes.png)](./crowd-lanes/)<br>**[Pedestrian Lanes](./crowd-lanes/)** · [live](https://blakecaldwell.net/emergence-lab/crowd-lanes/)<br>Walk toward goal and sidestep oncoming walkers &rarr; spontaneous two-way lanes. | [![Schelling Segregation](./previews/schelling-segregation.png)](./schelling-segregation/)<br>**[Schelling Segregation](./schelling-segregation/)** · [live](https://blakecaldwell.net/emergence-lab/schelling-segregation/)<br>Move if too few neighbors match your group &rarr; mild preference crystallizes into stark segregation. |
| [![Echo Chambers](./previews/echo-chambers.png)](./echo-chambers/)<br>**[Echo Chambers](./echo-chambers/)** · [live](https://blakecaldwell.net/emergence-lab/echo-chambers/)<br>Nudge opinions only within your tolerance &rarr; smooth diversity shatters into polarized clusters. | [![Rhythmic Applause](./previews/rhythmic-applause.png)](./rhythmic-applause/)<br>**[Rhythmic Applause](./rhythmic-applause/)** · [live](https://blakecaldwell.net/emergence-lab/rhythmic-applause/)<br>Clap at your natural tempo, nudging toward nearby claps &rarr; chaotic thunder locks into unison and breaks back. | |

### Physics & Criticality

*Avalanche cascades, magnetic phase transitions, critical wildfires, and acoustic wave nodes.*

| | | |
| :---: | :---: | :---: |
| [![Abelian Sandpile](./previews/sandpile.png)](./sandpile/)<br>**[Abelian Sandpile](./sandpile/)** · [live](https://blakecaldwell.net/emergence-lab/sandpile/)<br>Topple 1 grain to each neighbor at height 4 &rarr; stained-glass fractal mandalas. | [![Ising Phase Transition](./previews/ising-magnet.png)](./ising-magnet/)<br>**[Ising Phase Transition](./ising-magnet/)** · [live](https://blakecaldwell.net/emergence-lab/ising-magnet/)<br>Spins flip based on 4 neighbors and temperature &rarr; boiling fractal domains at criticality. | [![Forest Fire (SOC)](./previews/forest-fire.png)](./forest-fire/)<br>**[Forest Fire (SOC)](./forest-fire/)** · [live](https://blakecaldwell.net/emergence-lab/forest-fire/)<br>Empty soil sprouts trees; rare lightning ignites clusters &rarr; self-tuned critical wildfire fronts. |
| [![Chladni Wave Nodes](./previews/chladni-patterns.png)](./chladni-patterns/)<br>**[Chladni Wave Nodes](./chladni-patterns/)** · [live](https://blakecaldwell.net/emergence-lab/chladni-patterns/)<br>Sand jitters by vibration and rests at zero amplitude &rarr; razor-sharp standing-wave mandalas. | [![Rayleigh–Bénard Convection](./previews/convection-cells.png)](./convection-cells/)<br>**[Rayleigh–Bénard Convection](./convection-cells/)** · [live](https://blakecaldwell.net/emergence-lab/convection-cells/)<br>Heat fluid from below and cool from above &rarr; self-organized rising thermal plumes and rolling cells. | |

## Repository Layout

- `index.html` — Main showcase gallery with category filters and hover-to-animate GIF previews
- `shared/` — Shared HUD stylesheet (`demo.css`), simulation shell (`demo-shell.js`), field-note explanations (`explanations.js`, `demo-guide.js`), and simulation metadata (`catalog.js`)
- `previews/` — Static PNG screenshots and animated hover GIF previews captured from each live simulation
- `scripts/capture-previews.mjs` — Zero-dependency Chrome CDP + `ffmpeg` script to regenerate PNGs and animated GIFs
- `<simulation>/` — Self-contained simulation subdirectories
