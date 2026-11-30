# Bacterial Chemotaxis

> **Finding food without being able to steer** — *Swarms & Biology*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/chemotaxis/)** · [All Simulations](../README.md)

![Bacterial Chemotaxis simulation preview](../previews/chemotaxis.gif)

## What You're Seeing

E. coli bacteria are too tiny to sense a chemical gradient from head to tail, so they cannot aim toward food. Instead, they execute a biased random walk: swim straight, and tumble randomly far less often whenever sugar concentration is higher than it was a moment ago.

- **Local rule:** Compare current nutrient level with the last instant: if rising, keep swimming straight; if falling, tumble randomly.
- **Emergent behavior:** Blind random walkers reliably swarm onto invisible nutrient peaks and flee toxic repellents.

### Try It

Click or drag to drop fresh sugar peaks—or switch to Repellent in controls to scatter the colony.

- **Controls:** Sensitivity · Base tumble rate · Brush mode
- **Presets / Modes:** Drop Sugar · Drop Repellent
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

Because *Escherichia coli* cells (~2 µm long) are too small to reliably measure a chemical concentration difference across their own body length, they navigate via **temporal sensing** and a **biased random walk** ("run-and-tumble"). By comparing current chemoattractant concentration to a short molecular memory of recent levels, bacteria suppress random tumbles when conditions improve—reliably climbing invisible gradients toward sugar peaks and fleeing repellents.

### References & Further Reading

- **Wikipedia:** [Chemotaxis](https://en.wikipedia.org/wiki/Chemotaxis)
- Berg, H. C. & Brown, D. A. (1972). *Chemotaxis in Escherichia coli analysed by three-dimensional tracking*. Nature.
- Berg, H. C. (2004). *E. coli in Motion*. Springer.

## Technical Implementation

HTML5 Canvas 2D in `main.js` simulating run-and-tumble bacterial agents with short-term concentration memory over interactive Gaussian attractant (sugar) and repellent fields.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/chemotaxis/`

## Explore More

- **More in Swarms & Biology:** [Murmuration](../starlings/) · [Ant Colony Foraging](../ant-colony/) · [Physarum Slime Mold](../slime-mold/) · [Termite Woodchips](../termite-mound/)
- **Gallery:** [Back to all 36 simulations](../README.md)
