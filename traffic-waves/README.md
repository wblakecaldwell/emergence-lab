# Phantom Traffic Jams

> **Traffic jams caused by nothing at all** — *Crowds & Society*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/traffic-waves/)** · [All Simulations](../README.md)

![Phantom Traffic Jams simulation preview](../previews/traffic-waves.gif)

## What You're Seeing

Even on a perfectly circular highway with no red lights, merges, or accidents, dense traffic is inherently unstable. A single driver tapping the brakes for a fraction of a second triggers a chain reaction that grows into a red stop-and-go jam.

- **Local rule:** Accelerate smoothly toward target speed, but brake proportionally when the car ahead gets close.
- **Emergent behavior:** Phantom shockwave jams that propagate steadily backward around the ring against the flow of traffic.

### Try It

Click on the ring to make a car tap its brakes, or enable Autonomous Smoother in controls.

- **Controls:** Car density
- **Presets / Modes:** Autonomous Smoother Car
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Real-world ring-road experiments (Sugiyama et al., 2008) confirmed that dense traffic is dynamically unstable even with zero bottlenecks, intersections, or lane changes. When vehicle density exceeds a critical threshold, human reaction delay amplifies tiny braking perturbations into a **stop-and-go shockwave** that travels backward relative to the flow of cars. Introducing even a single smooth-driving autonomous vehicle can damp the instability.

### References & Further Reading

- **Wikipedia:** [Traffic wave](https://en.wikipedia.org/wiki/Traffic_wave)
- Sugiyama, Y. et al. (2008). *Traffic jams without bottlenecks—experimental evidence for the physical mechanism of the formation of a jam*. New Journal of Physics.
- Stern, R. E. et al. (2018). *Dissipation of stop-and-go traffic waves via control of autonomous vehicles*. Transportation Research Part C.

## Technical Implementation

HTML5 Canvas 2D in `main.js` simulating a 1D ring road of vehicles governed by an Intelligent Driver Model (IDM)-style car-following law, with click-to-brake perturbation and an optional Autonomous Smoother Car toggle.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/traffic-waves/`

## Explore More

- **More in Crowds & Society:** [Pedestrian Lanes](../crowd-lanes/) · [Schelling Segregation](../schelling-segregation/) · [Echo Chambers](../echo-chambers/)
- **Gallery:** [Back to all 36 simulations](../README.md)
