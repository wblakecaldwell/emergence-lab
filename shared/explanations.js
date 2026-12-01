/**
 * Curated field-note explanations for all 38 Emergence simulations.
 * Each entry explains what is happening, the local rule, the emergent result, how to experiment,
 * and a recommended Wikipedia article for deeper reading.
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
    wiki: { label: 'Flocking', url: 'https://en.wikipedia.org/wiki/Flocking' },
  },
  arrows: {
    category: 'Growth & Morphogenesis',
    headline: 'Self-packing geometry from 3 seeds',
    summary:
      'Starting from three arrows radiating at 120°, new arrows sprout one by one from the open midpoint closest to the center. Every sprout picks an outward angle and shortens itself if needed so no two segments ever touch or cross.',
    rule: 'Find the closest unused midpoint, branch at 30°–75° outward, and trim length to avoid all collisions.',
    emergence: 'An intricate, space-filling radial lattice that looks hand-drawn yet follows one geometric rule.',
    tryIt: 'Drag to wiggle the structure, double-click a line to prune it, or double-click empty space to plant a new seed.',
    wiki: { label: 'Space-filling tree', url: 'https://en.wikipedia.org/wiki/Space-filling_tree' },
  },
  'ant-colony': {
    category: 'Swarms & Biology',
    headline: 'Shortest paths without a map',
    summary:
      'Individual ants wander almost blindly, leaving fading trails of blue home-scent as they search and bright orange food-scent on the return trip. Because shorter routes are traversed more frequently before scent evaporates, they naturally win out.',
    rule: 'Follow stronger food or home pheromones probabilistically; reinforce the trail when carrying food home.',
    emergence: 'Self-optimizing foraging highways that reroute automatically around newly placed barriers.',
    tryIt: 'Drag to paint fresh food sources, or switch to Wall in controls to build a maze.',
    wiki: {
      label: 'Ant colony optimization algorithms',
      url: 'https://en.wikipedia.org/wiki/Ant_colony_optimization_algorithms',
    },
  },
  'slime-mold': {
    category: 'Swarms & Biology',
    headline: 'Brainless vascular engineering',
    summary:
      'Physarum polycephalum is a single-celled slime mold famous for recreating real subway maps. Here, thousands of simple agents sense chemical trails ahead-left, ahead, and ahead-right, steering toward the strongest signal and depositing their own.',
    rule: 'Sample three forward sensors, turn toward the highest trail density, step forward, and deposit pheromone.',
    emergence: 'Pulsing, self-healing organic transport networks that balance efficiency with redundancy.',
    tryIt: 'Click or drag anywhere to drop glowing nutrient hubs and watch veins rewire toward them.',
    wiki: { label: 'Physarum polycephalum', url: 'https://en.wikipedia.org/wiki/Physarum_polycephalum' },
  },
  'nca-baseline': {
    category: 'Artificial Life',
    headline: 'Morphogenesis from a single pixel',
    summary:
      'There is no hidden blueprint, coordinate grid, or template anywhere in this simulation. Every living cell runs the exact same tiny neural network (8,320 weights) looking only at its 3×3 neighborhood across RGBA color and 12 hidden chemical channels.',
    rule: 'Each cell perceives its 3×3 neighbors, computes a neural update, and exchanges hidden morphogen signals.',
    emergence: 'Complex creatures grow from 1 pixel and genuinely regenerate missing limbs after being sliced.',
    tryIt: 'Drag across the organism to slice off a section and watch neighboring cells coordinate its regrowth.',
    wiki: { label: 'Morphogenesis', url: 'https://en.wikipedia.org/wiki/Morphogenesis' },
  },
  'nca-lab': {
    category: 'Artificial Life',
    headline: 'An open Neural CA petri dish',
    summary:
      'This 144×144 lab runs live 16-channel Neural Cellular Automata in an open arena. Because each organism is encoded purely in local update weights, you can graft tissue between regions, rotate cells’ sense of “up,” or swap DNA mid-life.',
    rule: 'Every pixel executes a shared local neural rule over its 3×3 patch—no global coordinates or stencil.',
    emergence: 'Multi-seed colonies, living tissue grafts, rotating growth axes, and real-time metamorphosis.',
    tryIt: 'Use the bottom dock to slice, plant seeds, graft living patches, or inspect a cell’s 16 channels.',
    wiki: { label: 'Cellular neural network', url: 'https://en.wikipedia.org/wiki/Cellular_neural_network' },
  },
  'particle-life': {
    category: 'Artificial Life',
    headline: 'Lifelike chemistry from a 5×5 table',
    summary:
      'Five particle species interact through a small matrix of short-range attraction and repulsion forces. Because forces can be asymmetric—species A chasing B while B flees A—inanimate dots spontaneously self-assemble into active, swimming structures.',
    rule: 'Each color pair applies a fixed push or pull force within a short interaction radius.',
    emergence: 'Self-propelled gliders, pulsing cell membranes, chasing snakes, and artificial organelles.',
    tryIt: 'Drag through the soup to stir clusters, or click Randomize in controls to discover new physics.',
    wiki: { label: 'Artificial life', url: 'https://en.wikipedia.org/wiki/Artificial_life' },
  },
  'termite-mound': {
    category: 'Swarms & Biology',
    headline: 'Architecture without a blueprint',
    summary:
      'Blind termites wander randomly across a field of scattered woodchips following just two reflexes. Larger piles have a higher chance of catching passing carriers, creating a positive feedback loop that sweeps scattered noise into a few tidy mounds.',
    rule: 'If empty-handed and you hit a chip, pick it up. If carrying one and you hit another, drop it.',
    emergence: 'Uniformly scattered clutter gradually condenses into sparse, seemingly planned clusters.',
    tryIt: 'Drag to scatter fresh woodchips and raise simulation speed in controls to watch mounds merge.',
    wiki: { label: 'Stigmergy', url: 'https://en.wikipedia.org/wiki/Stigmergy' },
  },
  'reaction-diffusion': {
    category: 'Growth & Morphogenesis',
    headline: 'How nature paints stripes and spots',
    summary:
      'In 1952 Alan Turing showed how two diffusing chemicals—an activator and an inhibitor—can break symmetry and sculpt biological patterns. Tiny changes in feed and kill rates shift the same equations between coral, fingerprints, spots, and dividing cells.',
    rule: 'Chemical A feeds in while B consumes A to replicate; both diffuse at different speeds across the grid.',
    emergence: 'Self-organizing coral labyrinths, leopard spots, pulsing waves, and cell-like mitosis.',
    tryIt: 'Drag anywhere to seed chemical B, or switch pattern presets in controls to explore Turing regimes.',
    wiki: { label: 'Turing pattern', url: 'https://en.wikipedia.org/wiki/Turing_pattern' },
  },
  fireflies: {
    category: 'Swarms & Biology',
    headline: 'Spontaneous unison in the dark',
    summary:
      'Southeast Asian fireflies can flash in breathtaking unison across entire riverbanks without a conductor. Each firefly here ticks on its own internal phase clock; whenever a nearby neighbor flashes, it nudges its own clock slightly forward.',
    rule: 'Advance your internal clock steadily; when a neighbor within vision radius flashes, jump ahead slightly.',
    emergence: 'Traveling waves of bioluminescence that gradually lock the entire meadow into a single heartbeat.',
    tryIt: 'Drag through the meadow to scramble local clocks and watch synchronization waves sweep back.',
    wiki: { label: 'Kuramoto model', url: 'https://en.wikipedia.org/wiki/Kuramoto_model' },
  },
  'cyclic-ecosystem': {
    category: 'Artificial Life',
    headline: 'Rock-paper-scissors spiral galaxies',
    summary:
      'Three competing microbial species form a closed food loop: Magenta consumes Cyan, Cyan consumes Gold, and Gold consumes Magenta. Because no single species can dominate forever, local territorial battles curl into endlessly rotating spiral waves.',
    rule: 'Each cell only interacts with its immediate neighbors in a cyclic three-way predator-prey loop.',
    emergence: 'Self-sustaining, interlocking spiral galaxies that preserve biodiversity through spatial waves.',
    tryIt: 'Drag across the petri dish to stir the populations and nucleate fresh spiral centers.',
    wiki: {
      label: 'Rock paper scissors § Bacteria',
      url: 'https://en.wikipedia.org/wiki/Rock_paper_scissors#Bacteria',
    },
  },
  'langtons-ant': {
    category: 'Artificial Life',
    headline: 'Order snapping out of 10,000 steps of chaos',
    summary:
      'Langton’s Ant is a tiny Turing machine walking on a grid of colored tiles. For roughly 10,000 steps it scribbles what looks like pure, unpredictable noise—and then, with no change to its rule, suddenly locks into a repeating 104-step diagonal highway forever.',
    rule: 'Read the tile beneath you: turn right on light, left on dark, flip the tile color, and step forward.',
    emergence: 'Apparent randomness abruptly crystallizes into an infinite, self-building geometric highway.',
    tryIt: 'Click anywhere to drop additional ants and watch their trails collide and tangle.',
    wiki: { label: "Langton's ant", url: 'https://en.wikipedia.org/wiki/Langton%27s_ant' },
  },
  'traffic-waves': {
    category: 'Crowds & Society',
    headline: 'Traffic jams caused by nothing at all',
    summary:
      'Even on a perfectly circular highway with no red lights, merges, or accidents, dense traffic is inherently unstable. A single driver tapping the brakes for a fraction of a second triggers a chain reaction that grows into a red stop-and-go jam.',
    rule: 'Accelerate smoothly toward target speed, but brake proportionally when the car ahead gets close.',
    emergence: 'Phantom shockwave jams that propagate steadily backward around the ring against the flow of traffic.',
    tryIt: 'Click on the ring to make a car tap its brakes, or enable Autonomous Smoother in controls.',
    wiki: { label: 'Traffic wave', url: 'https://en.wikipedia.org/wiki/Traffic_wave' },
  },
  sandpile: {
    category: 'Physics & Criticality',
    headline: 'Self-organized criticality in sand',
    summary:
      'Drop grains onto a grid and enforce one dead-simple avalanche rule: any cell holding 4 or more grains spills one to each of its four neighbors. That cascade alone unfolds into intricate, symmetrical fractal mandalas and power-law avalanches.',
    rule: 'Whenever a cell reaches 4 grains, subtract 4 and add 1 grain to each orthogonal neighbor.',
    emergence: 'Stained-glass fractal patterns with crisp geometric domains born purely from integer toppling.',
    tryIt: 'Click anywhere to drop 4,000 extra grains and watch a fresh cascade ripple outward.',
    wiki: { label: 'Abelian sandpile model', url: 'https://en.wikipedia.org/wiki/Abelian_sandpile_model' },
  },
  'crystal-growth': {
    category: 'Growth & Morphogenesis',
    headline: 'Frost and lightning from random walks',
    summary:
      'Diffusion-Limited Aggregation (DLA) models how frost ferns, coral, and lightning bolts branch. Wandering particles bounce around at random until they touch the frozen cluster; protruding tips intercept newcomers first, shielding the valleys behind them.',
    rule: 'Particles perform a pure random walk and permanently freeze the instant they touch the cluster.',
    emergence: 'Delicate, scale-free fractal tendrils whose branching geometry emerges purely from tip shielding.',
    tryIt: 'Click anywhere to plant an extra seed crystal and watch neighboring structures compete for walkers.',
    wiki: {
      label: 'Diffusion-limited aggregation',
      url: 'https://en.wikipedia.org/wiki/Diffusion-limited_aggregation',
    },
  },
  'leaf-venation': {
    category: 'Growth & Morphogenesis',
    headline: 'How leaves weave their vascular network',
    summary:
      'Botanical veins grow via space colonization: scattered hormone (auxin) droplets attract the single nearest vein tip within range. Tips grow toward the average pull of nearby droplets and consume them on arrival, naturally branching to nourish the whole blade.',
    rule: 'Each nutrient dot pulls on its closest vein node; tips extend along the average local pull vector.',
    emergence: 'Lifelike botanical venation and recursive vascular trees with realistic branching angles.',
    tryIt: 'Drag across the canvas to sprinkle fresh nutrient buds and guide new veins wherever you like.',
    wiki: { label: 'Leaf § Venation', url: 'https://en.wikipedia.org/wiki/Leaf#Venation' },
  },
  'game-of-life': {
    category: 'Artificial Life',
    headline: 'Universal computation from two sentences',
    summary:
      'John Conway’s 1970 cellular automaton proved that remarkably rich, lifelike behavior requires almost no machinery. From just birth and survival counts on an 8-neighbor square grid arise moving spaceships, rhythmic oscillators, and even Turing-complete computers.',
    rule: 'A live cell survives with 2 or 3 live neighbors; a dead cell is born with exactly 3.',
    emergence: 'Self-propagating gliders, periodic oscillators, and factories that fire endless streams of ships.',
    tryIt: 'Drag to paint living cells, or switch between Glider Guns and primordial Soup in controls.',
    wiki: { label: "Conway's Game of Life", url: 'https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life' },
  },
  lenia: {
    category: 'Artificial Life',
    headline: 'Continuous artificial lifeforms',
    summary:
      'Lenia generalizes Conway’s Game of Life from discrete 0/1 pixels and jumps into smooth, continuous space, time, and states. Each cell integrates a ring-shaped neighborhood kernel and grows or shrinks gently, giving rise to organic, swimming creatures.',
    rule: 'Convolve each cell with a smooth ring kernel and apply a bell-shaped growth function over time.',
    emergence: 'Gliding, pulsing, amoeba-like digital organisms that bend, collide, and sometimes self-replicate.',
    tryIt: 'Click anywhere to spawn a new Lenia microbe in the petri dish and watch them interact.',
    wiki: { label: 'Lenia', url: 'https://en.wikipedia.org/wiki/Lenia' },
  },
  'crowd-lanes': {
    category: 'Crowds & Society',
    headline: 'Why opposing crowds form neat lanes',
    summary:
      'Watch a busy crosswalk or subway corridor and you’ll see people spontaneously sort into alternating streams. Nobody is assigned a lane—each walker simply heads toward their goal and sidesteps slightly whenever an oncoming pedestrian blocks their path.',
    rule: 'Walk toward your side of the corridor and gently sidestep oncoming pedestrians directly ahead.',
    emergence: 'Crisp, self-maintaining alternating two-way pedestrian highways that reduce collisions.',
    tryIt: 'Click inside the corridor to drop a pillar obstacle and watch lanes split and rejoin around it.',
    wiki: { label: 'Crowd simulation', url: 'https://en.wikipedia.org/wiki/Crowd_simulation' },
  },
  honeycomb: {
    category: 'Swarms & Biology',
    headline: 'Hexagons built from circles',
    summary:
      'Honeybees don’t actually measure 120° angles—they sculpt warm, cylindrical wax tubes. As the softened wax yields and neighboring circular cells press equally against one another, physics automatically relaxes the packing into the most material-efficient shape: hexagons.',
    rule: 'Each circular cell repels overlapping neighbors equally while gently pulled together by surface tension.',
    emergence: 'Near-perfect hexagonal beehive tessellations emerging purely from equal local pressure.',
    tryIt: 'Drag through the hive to deform cells, or click to inject a new cell and watch hexagons re-pack.',
    wiki: { label: 'Honeycomb theorem', url: 'https://en.wikipedia.org/wiki/Honeycomb_theorem' },
  },
  'predator-prey': {
    category: 'Swarms & Biology',
    headline: 'Living spatial waves of ecology',
    summary:
      'Grass spreads into empty soil, rabbits graze grass to multiply, and foxes hunt nearby rabbits to survive. Instead of settling into a static balance, these local appetites chase one another across the map in sweeping boom-and-bust ecological waves.',
    rule: 'Grass regrows locally; rabbits move, eat grass, and breed; foxes hunt adjacent rabbits or starve.',
    emergence: 'Self-sustaining spiral and traveling waves of grass, rabbits, and foxes across the landscape.',
    tryIt: 'Drag anywhere to drop foxes, rabbits, or grass (switch brush in controls) and watch ripples spread.',
    wiki: {
      label: 'Lotka–Volterra equations',
      url: 'https://en.wikipedia.org/wiki/Lotka%E2%80%93Volterra_equations',
    },
  },
  'ising-magnet': {
    category: 'Physics & Criticality',
    headline: 'Boiling fractals at the critical point',
    summary:
      'A classic model of magnetism: each tiny atomic spin prefers to align with its 4 neighbors, while thermal agitation tries to flip it randomly. At low temperature spins freeze into solid domains; at high temperature they melt into noise; right at T = 2.27, fractal islands boil at every scale.',
    rule: 'Flip a spin if it lowers local neighbor energy, or probabilistically according to temperature T.',
    emergence: 'A sharp phase transition where scale-free, self-similar magnetic domains appear at criticality.',
    tryIt: 'Drag to flip magnetic regions, and slide Temperature across 2.27 in controls to cross the transition.',
    wiki: { label: 'Ising model', url: 'https://en.wikipedia.org/wiki/Ising_model' },
  },
  'differential-growth': {
    category: 'Growth & Morphogenesis',
    headline: 'How soft biological tissue folds itself',
    summary:
      'Ruffled kale leaves, creeping lichen, kelp blades, and the folding cerebral cortex all grow faster along their elastic outer margin than the space around them can comfortably hold. By simply splitting stretched edges while keeping non-adjacent nodes from colliding, a plain circle spontaneously buckles into intricate organic folds.',
    rule: 'Pull toward immediate loop neighbors, repel nearby non-neighbors, and insert a new node whenever an edge stretches.',
    emergence: 'Self-avoiding labyrinthine folds resembling ruffled leaves, lichen thalli, and brain-cortex gyrification.',
    tryIt: 'Click empty space to plant a new growing loop, or drag across folds to gently push the membrane.',
    wiki: { label: 'Pattern formation', url: 'https://en.wikipedia.org/wiki/Pattern_formation' },
  },
  'river-meanders': {
    category: 'Growth & Morphogenesis',
    headline: 'Why rivers never stay straight',
    summary:
      'Even a nearly straight river amplifies tiny disturbances: water moves faster along the outside of a slight bend—eroding the outer bank—and slower along the inside, depositing silt. Over time loops swing wider until they pinch off completely, leaving behind crescent oxbow lakes.',
    rule: 'Shift each bend outward proportionally to local and slightly upstream curvature; pinch off loops that touch.',
    emergence: 'Sweeping, self-similar S-curve meanders, scroll-bar floodplain scars, and isolated oxbow lakes.',
    tryIt: 'Click to drop a hard bedrock boulder in the river’s path, or drag the channel to bend it.',
    wiki: { label: 'Meander', url: 'https://en.wikipedia.org/wiki/Meander' },
  },
  'snowflake-growth': {
    category: 'Growth & Morphogenesis',
    headline: 'Six-fold symmetry from local vapor diffusion',
    summary:
      'Snowflakes look hand-carved, yet every arm grows independently from the exact same hexagonal crystal lattice. Water vapor diffuses through the air and freezes onto ice tips, which deplete local vapor and shield neighboring valleys—creating branching dendrites tuned by humidity and cold.',
    rule: 'Diffuse mobile water vapor across 6 hex neighbors; freeze receptive border cells as vapor accumulates.',
    emergence: 'Crisp six-fold stellar dendrites, faceted plates, and fernlike crystals sculpted purely by local diffusion.',
    tryIt: 'Switch presets in controls to cross between plates and dendrites, or click to plant a second crystal.',
    wiki: { label: 'Snowflake', url: 'https://en.wikipedia.org/wiki/Snowflake' },
  },
  'sand-dunes': {
    category: 'Growth & Morphogenesis',
    headline: 'Sculpting deserts from hopping grains',
    summary:
      'Desert ripples and crescent barchan dunes form without any blueprint. Wind lifts sand grains and hops them downwind; tiny bumps cast sheltered wind shadows where grains settle, while overly steep faces avalanche down to the angle of repose.',
    rule: 'Lift sand grains downwind by saltation length, trap them in wind shadows, and avalanche steep slopes.',
    emergence: 'Self-organizing transverse ripples and migrating crescent dunes that merge and travel across the desert.',
    tryIt: 'Drag to pile up fresh sand mounds (hold Shift to carve troughs) and watch the wind reshape them.',
    wiki: { label: 'Dune', url: 'https://en.wikipedia.org/wiki/Dune' },
  },
  'schelling-segregation': {
    category: 'Crowds & Society',
    headline: 'Extreme segregation from mild preferences',
    summary:
      'Economist Thomas Schelling proved in 1971 that stark residential segregation does not require extreme intolerance. Even when every resident is perfectly happy living in a diverse neighborhood—asking only that at least ~35% of neighbors share their group—individual relocations cascade into sharp divides.',
    rule: 'Check your 8 immediate neighbors; if fewer than your tolerance match your group, move to a random empty home.',
    emergence: 'A sudden macro-scale phase transition from mixed neighborhoods into sharply segregated enclaves.',
    tryIt: 'Drag to scramble a neighborhood, or slide Tolerance in controls to see how low the tipping point really is.',
    wiki: {
      label: "Schelling's model of segregation",
      url: 'https://en.wikipedia.org/wiki/Schelling%27s_model_of_segregation',
    },
  },
  'forest-fire': {
    category: 'Physics & Criticality',
    headline: 'Wildfires at the edge of criticality',
    summary:
      'In the Drossel-Schwabl forest fire model, trees sprout slowly across empty soil while rare lightning strikes ignite whatever connected stand they hit. Without any central tuning, the landscape self-organizes into a critical patchwork of small clearings and occasional sweeping megafires.',
    rule: 'Empty soil sprouts trees at a slow rate; rare lightning ignites a tree and spreads through adjacent canopy.',
    emergence: 'Self-organized criticality—shifting forest age domains and crackling wildfire fronts across every scale.',
    tryIt: 'Click or drag to strike lightning, or switch brushes in controls to plant groves or draw rocky firebreaks.',
    wiki: { label: 'Forest-fire model', url: 'https://en.wikipedia.org/wiki/Forest-fire_model' },
  },
  'echo-chambers': {
    category: 'Crowds & Society',
    headline: 'How open-mindedness sets the tipping point',
    summary:
      'In bounded-confidence opinion dynamics, people only listen to neighbors whose views are already within a personal tolerance window. Above a critical open-mindedness threshold, the crowd converges on consensus; slightly below it, a smooth spectrum shatters into isolated, polarized echo chambers.',
    rule: 'When two neighbors are within opinion tolerance, nudge their views—and positions—slightly closer together.',
    emergence: 'Spontaneous polarization into tightly knit, color-coded echo chambers separated by silent gaps.',
    tryIt: 'Slide Open-mindedness in controls across the tipping point, or drag to stir clusters together.',
    wiki: { label: 'Echo chamber (media)', url: 'https://en.wikipedia.org/wiki/Echo_chamber_(media)' },
  },
  'chladni-patterns': {
    category: 'Physics & Criticality',
    headline: 'Making invisible sound waves visible',
    summary:
      'Sprinkle fine sand on a vibrating metal plate and it seems to arrange itself into sacred geometry. No grain knows the whole shape—each grain simply bounces randomly wherever the plate is moving and comes to rest wherever standing waves cancel out to zero.',
    rule: 'Jitter each sand grain randomly in proportion to local standing-wave amplitude; stay still on nodal lines.',
    emergence: 'Chaotic dust snaps into crisp, symmetrical geometric mandalas defined purely by acoustic resonances.',
    tryIt: 'Switch resonance presets in controls to shake the sand into a new symmetry, or drag to scatter grains.',
    wiki: {
      label: 'Ernst Chladni § Chladni figures',
      url: 'https://en.wikipedia.org/wiki/Ernst_Chladni#Chladni_figures',
    },
  },
  'penguin-huddle': {
    category: 'Swarms & Biology',
    headline: 'A solid huddle that flows like a fluid',
    summary:
      'In -40°C Antarctic blizzards, emperor penguins pack tightly to conserve heat—yet no penguin is stuck on the freezing windward edge forever. Chilled outer penguins slowly shuffle around the perimeter to tuck into the sheltered leeward side, turning the entire colony into a warm conveyor belt.',
    rule: 'Feel heat loss when exposed upwind; the coldest boundary penguins peel off and shuffle to the sheltered rear.',
    emergence: 'A tight, protective huddle that steadily flows downwind so every penguin shares time in the warm core.',
    tryIt: 'Drag anywhere across the sky to rotate the blizzard wind and watch the huddle reorient its tail.',
    wiki: {
      label: 'Emperor penguin § Adaptations to cold',
      url: 'https://en.wikipedia.org/wiki/Emperor_penguin#Adaptations_to_cold',
    },
  },
  chemotaxis: {
    category: 'Swarms & Biology',
    headline: 'Finding food without being able to steer',
    summary:
      'E. coli bacteria are too tiny to sense a chemical gradient from head to tail, so they cannot aim toward food. Instead, they execute a biased random walk: swim straight, and tumble randomly far less often whenever sugar concentration is higher than it was a moment ago.',
    rule: 'Compare current nutrient level with the last instant: if rising, keep swimming straight; if falling, tumble randomly.',
    emergence: 'Blind random walkers reliably swarm onto invisible nutrient peaks and flee toxic repellents.',
    tryIt: 'Click or drag to drop fresh sugar peaks—or switch to Repellent in controls to scatter the colony.',
    wiki: { label: 'Chemotaxis', url: 'https://en.wikipedia.org/wiki/Chemotaxis' },
  },
  'bait-ball': {
    category: 'Swarms & Biology',
    headline: 'Living whirlpools under predator attack',
    summary:
      'When oceanic predators ambush a school of sardines, the fish don’t scatter randomly—they tighten into a dazzling, swirling bait ball. Each fish aligns with immediate neighbors while executing a sharp flash-expansion away from any predator in view, splitting the school into twin fountains that re-fuse behind it.',
    rule: 'Align and cohere with nearby sardines, and burst laterally away from any predator entering your vision cone.',
    emergence: 'Shimmering toroidal bait balls, flash-expansion shockwaves, and coordinated fountain evasion maneuvers.',
    tryIt: 'Move or drag your pointer through the school to hunt like a predator, or click to trigger a flash-burst.',
    wiki: { label: 'Bait ball', url: 'https://en.wikipedia.org/wiki/Bait_ball' },
  },
  'rolling-swarm': {
    category: 'Swarms & Biology',
    headline: 'Outrunning your own top speed',
    summary:
      'Fungus gnat larvae migrate in dense, writhing piles that roll across the forest floor at nearly twice the top speed of a single larva. Each individual only crawls at its normal pace—but larvae on top walk across the moving backs below them like passengers on an airport moving walkway.',
    rule: 'Crawl forward at one fixed speed relative to whatever is beneath you; drop at the front and climb back on at the rear.',
    emergence: 'Velocity stacking turns a pile of slow crawlers into a living tank tread that laps a solo racer.',
    tryIt: 'Click or drag above the swarm to drop extra larvae onto the stack and watch the speed multiplier climb.',
    wiki: {
      label: 'Collective animal behavior',
      url: 'https://en.wikipedia.org/wiki/Collective_animal_behavior',
    },
  },
  'braitenberg-vehicles': {
    category: 'Artificial Life',
    headline: 'Personality with zero brainpower',
    summary:
      'Neuroscientist Valentino Braitenberg showed that wiring two light sensors directly to two wheels—with no processor, memory, or goals—produces uncanny psychological illusions. Lime (Fear) flees light; Orange (Aggression) charges head-on; Pink (Love) slows to nestle beside a bulb; Cyan (Explorer) orbits curiously from light to light.',
    rule: 'Drive each wheel’s speed directly from either the same-side or opposite-side light sensor (+ speeds up, − slows down).',
    emergence: 'Simple two-wheeled buggies appear to flee, attack, nestle affectionately, or orbit light bulbs.',
    tryIt: 'Click any personality card at the bottom to isolate it, or drag the glowing light bulbs to herd them.',
    wiki: { label: 'Braitenberg vehicle', url: 'https://en.wikipedia.org/wiki/Braitenberg_vehicle' },
  },
  'elementary-ca': {
    category: 'Artificial Life',
    headline: '256 universes hidden in 8 bits',
    summary:
      'In a 1D Elementary Cellular Automaton, each pixel in the next row depends only on the 3 pixels directly above it—leaving just 8 possible local patterns and 256 total rules. Yet inside that tiny space live Sierpinski fractals (Rule 90), cryptographic randomness (Rule 30), and universal computation (Rule 110).',
    rule: 'Read the 3 pixels directly above each cell and look up its next 0/1 state in an 8-bit rule table.',
    emergence: 'Infinite fractals, unpredictable chaos, traffic jams, and interacting gliders capable of Turing-complete logic.',
    tryIt: 'Click or drag to inject seeds along the live row, or flip individual bits of the 8-bit rule in controls.',
    wiki: {
      label: 'Elementary cellular automaton',
      url: 'https://en.wikipedia.org/wiki/Elementary_cellular_automaton',
    },
  },
  'rhythmic-applause': {
    category: 'Crowds & Society',
    headline: 'From thunderous chaos to unison—and back',
    summary:
      'After a great concert, chaotic applause suddenly snaps into synchronized rhythmic clapping—then mysteriously dissolves back into noise. Physicists found audiences spontaneously halve their clapping tempo to narrow frequency spread so weak neighbor coupling can lock everyone in phase, until rising enthusiasm speeds them back up.',
    rule: 'Clap at your natural tempo and nudge your phase slightly toward loud claps from nearby audience members.',
    emergence: 'Spontaneous phase-locking into synchronized hall-wide applause waves and tempo-driven sync/chaos transitions.',
    tryIt: 'Toggle between Sync Tempo and Fast Enthusiasm, or turn Sound On to hear the hall lock into rhythm.',
    wiki: { label: 'Applause', url: 'https://en.wikipedia.org/wiki/Applause' },
  },
  'convection-cells': {
    category: 'Physics & Criticality',
    headline: 'Boiling order out of a flat layer of heat',
    summary:
      'Heat a shallow fluid evenly from below and cool it from above. At low heat, warmth simply conducts upward in stillness; past a critical buoyancy threshold, the flat state breaks symmetry and organizes into rhythmic rising plumes and counter-rotating Rayleigh–Bénard convection rolls.',
    rule: 'Advect velocity and temperature locally while applying upward buoyancy proportional to local heat.',
    emergence: 'Self-organized thermal plumes, mushroom caps, and steady rolling convection cells.',
    tryIt: 'Drag across the tank to inject rising hot plumes, or switch to Cool or Stir in controls.',
    wiki: {
      label: 'Rayleigh–Bénard convection',
      url: 'https://en.wikipedia.org/wiki/Rayleigh%E2%80%93B%C3%A9nard_convection',
    },
  },
};
