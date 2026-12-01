# Rhythmic Applause

> **Spontaneous unison in a dark concert hall** — *Crowds & Society*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/rhythmic-applause/)** · [All Simulations](../README.md)

![Rhythmic Applause simulation preview](../previews/rhythmic-applause.gif)

## What You're Seeing

After a great performance, a chaotic roar of applause often snaps—without any conductor—into a crisp, synchronized rhythmic beat, only to dissolve back into thunder when enthusiasm surges. Each audience member claps at their own natural tempo while subtly adjusting to the rhythm they hear around them.

- **Local rule:** Clap at your natural frequency while nudging your phase toward nearby clappers and the hall's collective beat.
- **Emergent behavior:** Spontaneous global synchronization at slower period-doubled tempos, and abrupt collapse into incoherent thunder when fast enthusiasm widens tempo dispersion.

### Try It

Watch the bottom-left Kuramoto phase dial lock into a single glowing vector, then switch **Audience mode** to **Fast Enthusiasm** to see synchronization shatter. Toggle **Sound: On** to hear the live Web Audio clap chorus, or click anywhere in the hall to seed a local synchronized cluster.

- **Controls:** Acoustic coupling · Tempo spread · Audience mode (Sync Tempo / Fast Enthusiasm) · Sound toggle
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

In 2000, Zoltán Néda, Erzsébet Ravasz, Yves Brechet, Tamás Vicsek, and Albert-László Barabási recorded concerts in Eastern Europe and published their classic *Nature* paper explaining **rhythmic applause** through the **Kuramoto model** of coupled oscillators. They discovered that people cannot synchronize while clapping rapidly because individual fast-clapping speeds vary too widely; only when the audience collectively shifts to slower, period-doubled clapping does frequency dispersion drop below the Kuramoto critical threshold—allowing unison to emerge.

### References & Further Reading

- **Wikipedia:** [Kuramoto model](https://en.wikipedia.org/wiki/Kuramoto_model)
- Néda, Z., Ravasz, E., Brechet, Y., Vicsek, T. & Barabási, A.-L. (2000). *The sound of many hands clapping*. Nature, 403, 849–850.

## Technical Implementation

HTML5 Canvas 2D in `main.js` with optional Web Audio API filtered-noise clap synthesis (disabled by default). Models ~280 seated Kuramoto phase oscillators in curved auditorium rows with combined local + global acoustic coupling and a live phase-coherence dial.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/rhythmic-applause/`

## Explore More

- **More in Crowds & Society:** [Phantom Traffic Jams](../traffic-waves/) · [Pedestrian Lanes](../crowd-lanes/) · [Schelling Segregation](../schelling-segregation/) · [Echo Chambers](../echo-chambers/)
- **Gallery:** [Back to all 38 simulations](../README.md)
