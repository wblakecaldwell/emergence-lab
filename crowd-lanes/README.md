# Pedestrian Lanes

> **Why opposing crowds form neat lanes** — *Crowds & Society*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/crowd-lanes/)** · [All Simulations](../README.md)

![Pedestrian Lanes simulation preview](../previews/crowd-lanes.gif)

## What You're Seeing

Watch a busy crosswalk or subway corridor and you’ll see people spontaneously sort into alternating streams. Nobody is assigned a lane—each walker simply heads toward their goal and sidesteps slightly whenever an oncoming pedestrian blocks their path.

- **Local rule:** Walk toward your side of the corridor and gently sidestep oncoming pedestrians directly ahead.
- **Emergent behavior:** Crisp, self-maintaining alternating two-way pedestrian highways that reduce collisions.

### Try It

Click inside the corridor to drop a pillar obstacle and watch lanes split and rejoin around it.

- **Controls:** Crowd density
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

In bidirectional pedestrian corridors, opposing streams spontaneously segregate into alternating **uni-directional lanes** without signage or coordination—a classic example of **non-equilibrium self-organization** in active matter. Helbing and Molnár’s **Social Force Model** explains this via asymmetric collision avoidance: walkers moving against oncoming traffic experience frequent lateral deflections until they align behind someone walking the same direction.

### References & Further Reading

- **Wikipedia:** [Crowd simulation](https://en.wikipedia.org/wiki/Crowd_simulation)
- Helbing, D. & Molnár, P. (1995). *Social force model for pedestrian dynamics*. Physical Review E.
- Helbing, D., Farkas, I., & Vicsek, T. (2000). *Simulating dynamical features of escape panic*. Nature.

## Technical Implementation

HTML5 Canvas 2D in `main.js` integrating bidirectional pedestrian agents with goal-seeking propulsion, forward-cone oncoming avoidance, pairwise repulsion, and clickable corridor pillar obstacles.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/crowd-lanes/`

## Explore More

- **More in Crowds & Society:** [Phantom Traffic Jams](../traffic-waves/) · [Schelling Segregation](../schelling-segregation/) · [Echo Chambers](../echo-chambers/)
- **Gallery:** [Back to all 36 simulations](../README.md)
