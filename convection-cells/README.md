# Rayleigh–Bénard Convection

> **Heated fluid self-organizes into rolling thermal cells** — *Physics & Criticality*

**[Launch Live Simulation](https://blakecaldwell.net/emergence-lab/convection-cells/)** · [All Simulations](../README.md)

![Rayleigh–Bénard Convection simulation preview](../previews/convection-cells.gif)

## What You're Seeing

Heat a thin layer of fluid uniformly from below while cooling it from above. At low heating, heat simply conducts silently upward. Push the buoyancy past a critical threshold and the motionless fluid spontaneously breaks symmetry—erupting into rising molten mushroom plumes and counter-rotating **convection rolls**.

- **Local rule:** Hot fluid expands and experiences upward buoyancy while cool fluid sinks, coupled to incompressible Navier–Stokes flow and thermal diffusion.
- **Emergent behavior:** Self-organized Rayleigh–Bénard convection cells, curling thermal mushroom caps, and turbulent plume cascades at high Rayleigh numbers.

### Try It

Drag anywhere in the tank in **Heat** mode to spawn a rising molten plume, switch to **Cool** to drop a sinking cold finger from above, or choose **Stir** to shear the convection rolls. Lower **Buoyancy** or raise **Viscosity** to watch active convection calm back into smooth laminar conduction.

- **Controls:** Buoyancy (Rayleigh) · Thermal diffusion · Viscosity · Brush mode (Heat / Cool / Stir)
- **Shortcuts:** `Space` to pause/resume · `R` to reset · `I` to toggle the Field Note card

## The Science Behind It

**Rayleigh–Bénard convection** (Henri Bénard, 1900; Lord Rayleigh, 1916) is a landmark instability in fluid dynamics and pattern formation. The transition from conduction to organized convection rolls is governed by the dimensionless **Rayleigh number** `Ra`, which compares buoyant driving against viscous drag and thermal diffusion. The exact same instability drives Earth's mantle plumes, atmospheric thunderheads, ocean thermohaline circulation, and the boiling granulation cells on the surface of the Sun.

### References & Further Reading

- **Wikipedia:** [Rayleigh–Bénard convection](https://en.wikipedia.org/wiki/Rayleigh%E2%80%93B%C3%A9nard_convection)
- Rayleigh, Lord (1916). *On convection currents in a horizontal layer of fluid, when the higher temperature is on the under side*. Philos. Mag. 32, 529–546.
- Stam, J. (1999). *Stable Fluids*. SIGGRAPH '99.

## Technical Implementation

HTML5 Canvas 2D in `main.js`. Solves the 2D incompressible Boussinesq fluid equations on an aspect-matched ~128×72 grid using semi-Lagrangian advection, Gauss–Seidel diffusion, and Jacobi pressure projection, overlaid with 600 advected streamline tracer particles.

- **Directory files:** `index.html`, `main.js`
- **Shared shell:** Uses `../shared/demo-shell.js`, `../shared/demo-guide.js`, and `../shared/demo.css`
- **Run locally:** From the repository root, start any static server (e.g. `python3 -m http.server 8000`) and open `http://localhost:8000/convection-cells/`

## Explore More

- **More in Physics & Criticality:** [Abelian Sandpile](../sandpile/) · [Ising Phase Transition](../ising-magnet/) · [Forest Fire (SOC)](../forest-fire/) · [Chladni Wave Nodes](../chladni-patterns/)
- **Gallery:** [Back to all 38 simulations](../README.md)
