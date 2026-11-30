# Emperor Penguin Huddle

> **A solid huddle that flows like a fluid** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/penguin-huddle/)** · [All Simulations](../README.md)

![Emperor Penguin Huddle simulation preview](../previews/penguin-huddle.gif)

## What You're Seeing

In -40°C Antarctic blizzards, emperor penguins pack tightly to conserve heat—yet no penguin is stuck on the freezing windward edge forever. Chilled outer penguins slowly shuffle around the perimeter to tuck into the sheltered leeward side, turning the entire colony into a warm conveyor belt.

- **Local rule:** Feel heat loss when exposed upwind; the coldest boundary penguins peel off and shuffle to the sheltered rear.
- **Emergent behavior:** A tight, protective huddle that steadily flows downwind so every penguin shares time in the warm core.

### Try It

Drag anywhere across the sky to rotate the blizzard wind and watch the huddle reorient its tail.

- **Controls:** Wind speed · Wind angle · Huddle size
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

To survive Antarctic winter blizzards down to -40 °C, emperor penguins (*Aptenodytes forsteri*) form dense **thermoregulatory huddles** that act like a slow-moving fluid. Modeling heat loss across a windward boundary shows that when the coldest exposed penguins peel off and shuffle along the leeward edge, the entire huddle steadily migrates downwind—ensuring equitable heat sharing with no central organizer.

### References & Further Reading

- **Wikipedia:** [Emperor penguin § Adaptations to cold](https://en.wikipedia.org/wiki/Emperor_penguin#Adaptations_to_cold)
- Waters, A., Blanchette, F., & Kim, A. D. (2012). *Modeling huddling penguins*. PLOS ONE.
- Zitterbart, D. P. et al. (2011). *Coordinated movements prevent jamming in an Emperor penguin huddle*. PLOS ONE.

## Technical Implementation

HTML5 Canvas 2D in `main.js` simulating tightly packed penguin agents with directional wind-chill exposure, thermal diffusion/core warmth coloring, boundary-peeling relocation along the leeward perimeter, and interactive wind rotation.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/penguin-huddle/`

## Explore More

- **More in Swarms & Biology:** [Murmuration](../starlings/) · [Ant Colony Foraging](../ant-colony/) · [Physarum Slime Mold](../slime-mold/) · [Termite Woodchips](../termite-mound/)
- **Gallery:** [Back to all 36 simulations](../README.md)
