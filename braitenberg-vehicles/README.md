# Braitenberg Vehicles

> **Personality with zero brainpower** — *Artificial Life*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/braitenberg-vehicles/)** · [All Simulations](../README.md)

![Braitenberg Vehicles simulation preview](../previews/braitenberg-vehicles.gif)

## What You're Seeing

Neuroscientist Valentino Braitenberg showed that wiring two light sensors directly to two wheels—with no processor, memory, or goals—produces uncanny psychological illusions. Lime (Fear) flees light; Orange (Aggression) charges head-on; Pink (Love) slows to nestle beside a bulb; Cyan (Explorer) orbits curiously from light to light.

- **Local rule:** Drive each wheel’s speed directly from either the same-side or opposite-side light sensor (+ speeds up, − slows down).
- **Emergent behavior:** Simple two-wheeled buggies appear to flee, attack, nestle affectionately, or orbit light bulbs.

### Try It

Click any personality card at the bottom to isolate it, or drag the glowing light bulbs to herd them.

- **Controls:** Personality wiring · Vehicle speed
- **Presets / Modes:** Mixed
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

In his 1984 thought-experiment book *Vehicles: Experiments in Synthetic Psychology*, neuroscientist Valentino Braitenberg showed that directly coupling two sensors to two motors—with zero symbolic reasoning, memory, or internal goals—produces behaviors observers instinctively interpret as emotions: **Fear** (ipsilateral excitatory), **Aggression** (contralateral excitatory), **Love** (ipsilateral inhibitory), and **Explorer** (contralateral inhibitory).

### References & Further Reading

- **Wikipedia:** [Braitenberg vehicle](https://en.wikipedia.org/wiki/Braitenberg_vehicle)
- Braitenberg, V. (1984). *Vehicles: Experiments in Synthetic Psychology*. MIT Press.

## Technical Implementation

HTML5 Canvas 2D in `main.js` simulating differential-drive two-wheeled vehicles sampling inverse-square light intensity at left/right antennae, with draggable light bulbs and per-personality isolation toggles.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/braitenberg-vehicles/`

## Explore More

- **More in Artificial Life:** [Growing Neural CA](../nca-baseline/) · [Living Petri Dish (NCA Lab)](../nca-lab/) · [Particle Life](../particle-life/) · [Cyclic Microbes](../cyclic-ecosystem/)
- **Gallery:** [Back to all 36 simulations](../README.md)
