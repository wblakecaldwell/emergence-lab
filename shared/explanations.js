/**
 * Curated field-note explanations for all 22 Emergence simulations.
 * Each entry explains what is happening, the local rule, the emergent result, and how to experiment.
 */

export const EXPLANATIONS = {
  starlings: {
    category: 'Swarms & Biology',
    headline: 'How a flock moves as one mind',
    summary:
      'Hundreds of starlings wheel through the sky in shimmering ribbons with no leader and no choreography. Each bird tracks a fixed count of neighbors rather than a fixed distance, so waves of turning propagate almost instantaneously across the entire flock.',
    rule: 'Every bird aligns with, coheres toward, and avoids crowding only its 7 nearest topological neighbors.',
    emergence: 'Fluid, twisting three-dimensional ribbons that split, braid, and re-fuse around predators.',
    tryIt: 'Drag quickly to slice through the flock, or press and hold to create a rising thermal.',
  },
  arrows: {
    category: 'Growth & Morphogenesis',
    headline: 'Self-packing geometry from 3 seeds',
    summary:
      'Starting from three arrows radiating at 120°, new arrows sprout one by one from the open midpoint closest to the center. Every sprout picks an outward angle and shortens itself if needed so no two segments ever touch or cross.',
    rule: 'Find the closest unused midpoint, branch at 30°–75° outward, and trim length to avoid all collisions.',
    emergence: 'An intricate, space-filling radial lattice that looks hand-drawn yet follows one geometric rule.',
    tryIt: 'Drag to wiggle the structure, double-click a line to prune it, or double-click empty space to plant a new seed.',
  },
  'ant-colony': {
    category: 'Swarms & Biology',
    headline: 'Shortest paths without a map',
    summary:
      'Individual ants wander almost blindly, leaving fading trails of blue home-scent as they search and bright orange food-scent on the return trip. Because shorter routes are traversed more frequently before scent evaporates, they naturally win out.',
    rule: 'Follow stronger food or home pheromones probabilistically; reinforce the trail when carrying food home.',
    emergence: 'Self-optimizing foraging highways that reroute automatically around newly placed barriers.',
    tryIt: 'Drag to paint fresh food sources, or switch to Wall in controls to build a maze.',
  },
  'slime-mold': {
    category: 'Swarms & Biology',
    headline: 'Brainless vascular engineering',
    summary:
      'Physarum polycephalum is a single-celled slime mold famous for recreating real subway maps. Here, thousands of simple agents sense chemical trails ahead-left, ahead, and ahead-right, steering toward the strongest signal and depositing their own.',
    rule: 'Sample three forward sensors, turn toward the highest trail density, step forward, and deposit pheromone.',
    emergence: 'Pulsing, self-healing organic transport networks that balance efficiency with redundancy.',
    tryIt: 'Click or drag anywhere to drop glowing nutrient hubs and watch veins rewire toward them.',
  },
  'nca-baseline': {
    category: 'Artificial Life',
    headline: 'Morphogenesis from a single pixel',
    summary:
      'There is no hidden blueprint, coordinate grid, or template anywhere in this simulation. Every living cell runs the exact same tiny neural network (8,320 weights) looking only at its 3×3 neighborhood across RGBA color and 12 hidden chemical channels.',
    rule: 'Each cell perceives its 3×3 neighbors, computes a neural update, and exchanges hidden morphogen signals.',
    emergence: 'Complex creatures grow from 1 pixel and genuinely regenerate missing limbs after being sliced.',
    tryIt: 'Drag across the organism to slice off a section and watch neighboring cells coordinate its regrowth.',
  },
  'nca-lab': {
    category: 'Artificial Life',
    headline: 'An open Neural CA petri dish',
    summary:
      'This 144×144 lab runs live 16-channel Neural Cellular Automata in an open arena. Because each organism is encoded purely in local update weights, you can graft tissue between regions, rotate cells’ sense of “up,” or swap DNA mid-life.',
    rule: 'Every pixel executes a shared local neural rule over its 3×3 patch—no global coordinates or stencil.',
    emergence: 'Multi-seed colonies, living tissue grafts, rotating growth axes, and real-time metamorphosis.',
    tryIt: 'Use the bottom dock to slice, plant seeds, graft living patches, or inspect a cell’s 16 channels.',
  },
  'particle-life': {
    category: 'Artificial Life',
    headline: 'Lifelike chemistry from a 5×5 table',
    summary:
      'Five particle species interact through a small matrix of short-range attraction and repulsion forces. Because forces can be asymmetric—species A chasing B while B flees A—inanimate dots spontaneously self-assemble into active, swimming structures.',
    rule: 'Each color pair applies a fixed push or pull force within a short interaction radius.',
    emergence: 'Self-propelled gliders, pulsing cell membranes, chasing snakes, and artificial organelles.',
    tryIt: 'Drag through the soup to stir clusters, or click Randomize in controls to discover new physics.',
  },
  'termite-mound': {
    category: 'Swarms & Biology',
    headline: 'Architecture without a blueprint',
    summary:
      'Blind termites wander randomly across a field of scattered woodchips following just two reflexes. Larger piles have a higher chance of catching passing carriers, creating a positive feedback loop that sweeps scattered noise into a few tidy mounds.',
    rule: 'If empty-handed and you hit a chip, pick it up. If carrying one and you hit another, drop it.',
    emergence: 'Uniformly scattered clutter gradually condenses into sparse, seemingly planned clusters.',
    tryIt: 'Drag to scatter fresh woodchips and raise simulation speed in controls to watch mounds merge.',
  },
  'reaction-diffusion': {
    category: 'Growth & Morphogenesis',
    headline: 'How nature paints stripes and spots',
    summary:
      'In 1952 Alan Turing showed how two diffusing chemicals—an activator and an inhibitor—can break symmetry and sculpt biological patterns. Tiny changes in feed and kill rates shift the same equations between coral, fingerprints, spots, and dividing cells.',
    rule: 'Chemical A feeds in while B consumes A to replicate; both diffuse at different speeds across the grid.',
    emergence: 'Self-organizing coral labyrinths, leopard spots, pulsing waves, and cell-like mitosis.',
    tryIt: 'Drag anywhere to seed chemical B, or switch pattern presets in controls to explore Turing regimes.',
  },
  fireflies: {
    category: 'Swarms & Biology',
    headline: 'Spontaneous unison in the dark',
    summary:
      'Southeast Asian fireflies can flash in breathtaking unison across entire riverbanks without a conductor. Each firefly here ticks on its own internal phase clock; whenever a nearby neighbor flashes, it nudges its own clock slightly forward.',
    rule: 'Advance your internal clock steadily; when a neighbor within vision radius flashes, jump ahead slightly.',
    emergence: 'Traveling waves of bioluminescence that gradually lock the entire meadow into a single heartbeat.',
    tryIt: 'Drag through the meadow to scramble local clocks and watch synchronization waves sweep back.',
  },
  'cyclic-ecosystem': {
    category: 'Artificial Life',
    headline: 'Rock-paper-scissors spiral galaxies',
    summary:
      'Three competing microbial species form a closed food loop: Magenta consumes Cyan, Cyan consumes Gold, and Gold consumes Magenta. Because no single species can dominate forever, local territorial battles curl into endlessly rotating spiral waves.',
    rule: 'Each cell only interacts with its immediate neighbors in a cyclic three-way predator-prey loop.',
    emergence: 'Self-sustaining, interlocking spiral galaxies that preserve biodiversity through spatial waves.',
    tryIt: 'Drag across the petri dish to stir the populations and nucleate fresh spiral centers.',
  },
  'langtons-ant': {
    category: 'Artificial Life',
    headline: 'Order snapping out of 10,000 steps of chaos',
    summary:
      'Langton’s Ant is a tiny Turing machine walking on a grid of colored tiles. For roughly 10,000 steps it scribbles what looks like pure, unpredictable noise—and then, with no change to its rule, suddenly locks into a repeating 104-step diagonal highway forever.',
    rule: 'Read the tile beneath you: turn right on light, left on dark, flip the tile color, and step forward.',
    emergence: 'Apparent randomness abruptly crystallizes into an infinite, self-building geometric highway.',
    tryIt: 'Click anywhere to drop additional ants and watch their trails collide and tangle.',
  },
  'traffic-waves': {
    category: 'Social & Physics',
    headline: 'Traffic jams caused by nothing at all',
    summary:
      'Even on a perfectly circular highway with no red lights, merges, or accidents, dense traffic is inherently unstable. A single driver tapping the brakes for a fraction of a second triggers a chain reaction that grows into a red stop-and-go jam.',
    rule: 'Accelerate smoothly toward target speed, but brake proportionally when the car ahead gets close.',
    emergence: 'Phantom shockwave jams that propagate steadily backward around the ring against the flow of traffic.',
    tryIt: 'Click on the ring to make a car tap its brakes, or enable Autonomous Smoother in controls.',
  },
  sandpile: {
    category: 'Social & Physics',
    headline: 'Self-organized criticality in sand',
    summary:
      'Drop grains onto a grid and enforce one dead-simple avalanche rule: any cell holding 4 or more grains spills one to each of its four neighbors. That cascade alone unfolds into intricate, symmetrical fractal mandalas and power-law avalanches.',
    rule: 'Whenever a cell reaches 4 grains, subtract 4 and add 1 grain to each orthogonal neighbor.',
    emergence: 'Stained-glass fractal patterns with crisp geometric domains born purely from integer toppling.',
    tryIt: 'Click anywhere to drop 4,000 extra grains and watch a fresh cascade ripple outward.',
  },
  'crystal-growth': {
    category: 'Growth & Morphogenesis',
    headline: 'Frost and lightning from random walks',
    summary:
      'Diffusion-Limited Aggregation (DLA) models how frost ferns, coral, and lightning bolts branch. Wandering particles bounce around at random until they touch the frozen cluster; protruding tips intercept newcomers first, shielding the valleys behind them.',
    rule: 'Particles perform a pure random walk and permanently freeze the instant they touch the cluster.',
    emergence: 'Delicate, scale-free fractal tendrils whose branching geometry emerges purely from tip shielding.',
    tryIt: 'Click anywhere to plant an extra seed crystal and watch neighboring structures compete for walkers.',
  },
  'leaf-venation': {
    category: 'Growth & Morphogenesis',
    headline: 'How leaves weave their vascular network',
    summary:
      'Botanical veins grow via space colonization: scattered hormone (auxin) droplets attract the single nearest vein tip within range. Tips grow toward the average pull of nearby droplets and consume them on arrival, naturally branching to nourish the whole blade.',
    rule: 'Each nutrient dot pulls on its closest vein node; tips extend along the average local pull vector.',
    emergence: 'Lifelike botanical venation and recursive vascular trees with realistic branching angles.',
    tryIt: 'Drag across the canvas to sprinkle fresh nutrient buds and guide new veins wherever you like.',
  },
  'game-of-life': {
    category: 'Artificial Life',
    headline: 'Universal computation from two sentences',
    summary:
      'John Conway’s 1970 cellular automaton proved that remarkably rich, lifelike behavior requires almost no machinery. From just birth and survival counts on an 8-neighbor square grid arise moving spaceships, rhythmic oscillators, and even Turing-complete computers.',
    rule: 'A live cell survives with 2 or 3 live neighbors; a dead cell is born with exactly 3.',
    emergence: 'Self-propagating gliders, periodic oscillators, and factories that fire endless streams of ships.',
    tryIt: 'Drag to paint living cells, or switch between Glider Guns and primordial Soup in controls.',
  },
  lenia: {
    category: 'Artificial Life',
    headline: 'Continuous artificial lifeforms',
    summary:
      'Lenia generalizes Conway’s Game of Life from discrete 0/1 pixels and jumps into smooth, continuous space, time, and states. Each cell integrates a ring-shaped neighborhood kernel and grows or shrinks gently, giving rise to organic, swimming creatures.',
    rule: 'Convolve each cell with a smooth ring kernel and apply a bell-shaped growth function over time.',
    emergence: 'Gliding, pulsing, amoeba-like digital organisms that bend, collide, and sometimes self-replicate.',
    tryIt: 'Click anywhere to spawn a new Lenia microbe in the petri dish and watch them interact.',
  },
  'crowd-lanes': {
    category: 'Social & Physics',
    headline: 'Why opposing crowds form neat lanes',
    summary:
      'Watch a busy crosswalk or subway corridor and you’ll see people spontaneously sort into alternating streams. Nobody is assigned a lane—each walker simply heads toward their goal and sidesteps slightly whenever an oncoming pedestrian blocks their path.',
    rule: 'Walk toward your side of the corridor and gently sidestep oncoming pedestrians directly ahead.',
    emergence: 'Crisp, self-maintaining alternating two-way pedestrian highways that reduce collisions.',
    tryIt: 'Click inside the corridor to drop a pillar obstacle and watch lanes split and rejoin around it.',
  },
  honeycomb: {
    category: 'Swarms & Biology',
    headline: 'Hexagons built from circles',
    summary:
      'Honeybees don’t actually measure 120° angles—they sculpt warm, cylindrical wax tubes. As the softened wax yields and neighboring circular cells press equally against one another, physics automatically relaxes the packing into the most material-efficient shape: hexagons.',
    rule: 'Each circular cell repels overlapping neighbors equally while gently pulled together by surface tension.',
    emergence: 'Near-perfect hexagonal beehive tessellations emerging purely from equal local pressure.',
    tryIt: 'Drag through the hive to deform cells, or click to inject a new cell and watch hexagons re-pack.',
  },
  'predator-prey': {
    category: 'Swarms & Biology',
    headline: 'Living spatial waves of ecology',
    summary:
      'Grass spreads into empty soil, rabbits graze grass to multiply, and foxes hunt nearby rabbits to survive. Instead of settling into a static balance, these local appetites chase one another across the map in sweeping boom-and-bust ecological waves.',
    rule: 'Grass regrows locally; rabbits move, eat grass, and breed; foxes hunt adjacent rabbits or starve.',
    emergence: 'Self-sustaining spiral and traveling waves of grass, rabbits, and foxes across the landscape.',
    tryIt: 'Drag anywhere to drop foxes, rabbits, or grass (switch brush in controls) and watch ripples spread.',
  },
  'ising-magnet': {
    category: 'Social & Physics',
    headline: 'Boiling fractals at the critical point',
    summary:
      'A classic model of magnetism: each tiny atomic spin prefers to align with its 4 neighbors, while thermal agitation tries to flip it randomly. At low temperature spins freeze into solid domains; at high temperature they melt into noise; right at T = 2.27, fractal islands boil at every scale.',
    rule: 'Flip a spin if it lowers local neighbor energy, or probabilistically according to temperature T.',
    emergence: 'A sharp phase transition where scale-free, self-similar magnetic domains appear at criticality.',
    tryIt: 'Drag to flip magnetic regions, and slide Temperature across 2.27 in controls to cross the transition.',
  },
};
