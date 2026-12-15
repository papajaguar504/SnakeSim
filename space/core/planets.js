// Planet, moon and asteroid types, and how likely each is by star. Pure data.
// Zones and trends: docs/vault/Planet-Types.md. Resources and the Utopia and Jungle types are game inventions.
export const TYPES = Object.freeze({
  lava:     { label: 'Lava world',     short: 'Lava', color: 0xd9481c, resources: ['metals', 'rare metals'] },
  barren:   { label: 'Barren rock',    short: 'Barren', color: 0x8d8276, resources: ['metals', 'silicates'] },
  toxic:    { label: 'Toxic world',    short: 'Toxic', color: 0xc9b458, resources: ['chemicals', 'silicates'] },
  desert:   { label: 'Desert world',   short: 'Desert', color: 0xc98b52, resources: ['silicates', 'metals'] },
  temperate:{ label: 'Temperate world', short: 'Temperate', color: 0x3f8fd0, resources: ['food', 'water', 'metals'] },
  jungle:   { label: 'Jungle world',   short: 'Jungle', color: 0x2f9e4f, resources: ['food', 'organic compounds', 'water'] },
  ocean:    { label: 'Ocean world',    short: 'Ocean', color: 0x2456b8, resources: ['water', 'food'] },
  utopia:   { label: 'Utopia world',   short: 'Utopia', color: 0x58e0c0, resources: ['metals', 'rare metals', 'silicates', 'water', 'food', 'organic compounds', 'chemicals', 'gas fuel', 'exotics'] },
  iron:     { label: 'Iron world',     short: 'Iron', color: 0x6f6a68, resources: ['metals', 'rare metals'] },
  strippedcore: { label: 'Stripped core', short: 'Stripped core', color: 0x7d6f66, resources: ['metals', 'silicates', 'chemicals'] },
  diamond:  { label: 'Diamond world', short: 'Diamond', color: 0xe6e0f0, resources: ['rare metals', 'exotics'] },
  ice:      { label: 'Barren ice',     short: 'Ice', color: 0xcfe4ee, resources: ['water', 'gas fuel'] },
  subneptune: { label: 'Sub-Neptune', short: 'Sub-Neptune', color: 0x9cc3d6, resources: ['gas fuel', 'chemicals', 'water'] },
  superpuff: { label: 'Super-puff', short: 'Super-puff', color: 0xb4cfd6, resources: ['gas fuel', 'chemicals', 'water'] },
  hycean:   { label: 'Hycean world', short: 'Hycean', color: 0x8fc8c4, resources: ['water', 'gas fuel', 'chemicals'] },
  steam:    { label: 'Steam world', short: 'Steam', color: 0xd4dce0, resources: ['water', 'chemicals'] },
  icegiant: { label: 'Ice giant',     short: 'Ice giant', color: 0x7fc7d9, resources: ['gas fuel', 'chemicals', 'water'] },
  gas:      { label: 'Gas giant',      short: 'Gas giant', color: 0xd9b38c, resources: ['gas fuel', 'exotics'] },
  asteroid: { label: 'Asteroid',       short: 'Asteroid', color: 0x9a9a9a, resources: ['metals', 'rare metals'] },
});

// Per star: how many planets, the chance of gas giants (rises with star mass: arXiv 1805.00023; the values are game
// choices), the chance of a sub-Neptune (Generation-Rules.md; A as F), and the weights of the living worlds in the habitable zone (game choices).
export const BY_STAR = Object.freeze({
  M: { planets: [5, 9], giants: 0.08, subneptune: 0.4, hz: { temperate: 1,   jungle: 0.2, ocean: 2,   desert: 3, utopia: 0 } },
  K: { planets: [4, 8], giants: 0.2, subneptune: 0.2,  hz: { temperate: 4,   jungle: 2,   ocean: 2,   desert: 2, utopia: 0.15 } },
  G: { planets: [4, 8], giants: 0.35, subneptune: 0.2, hz: { temperate: 4,   jungle: 2,   ocean: 2,   desert: 2, utopia: 0.15 } },
  F: { planets: [3, 7], giants: 0.5, subneptune: 0.2,  hz: { temperate: 2,   jungle: 1,   ocean: 2,   desert: 3, utopia: 0.03 } },
  A: { planets: [2, 6], giants: 0.65, subneptune: 0.2, hz: { temperate: 0.2, jungle: 0,   ocean: 0.5, desert: 3, utopia: 0 } },
  // Evolved stars (stage 7; all game choices, Generation-Rules.md): white dwarf 1 to 3 survivors, a gas giant in 1 of 4; red giant 2 to 4, far-out thawing worlds.
  WD: { planets: [1, 3], giants: 0.25, subneptune: 0, hz: { temperate: 0, jungle: 0, ocean: 0, desert: 0, utopia: 0 } },
  // Stage 8: pulsar 1 to 3 dead worlds; blue giant none or one gas giant (placed by its own rule, CONFIG.EVOLVED.blueGiant).
  NS: { planets: [1, 3], giants: 0, subneptune: 0, hz: { temperate: 0, jungle: 0, ocean: 0, desert: 0, utopia: 0 } },
  OB: { planets: [0, 1], giants: 0, subneptune: 0, hz: { temperate: 0, jungle: 0, ocean: 0, desert: 0, utopia: 0 } },
  RG: { planets: [2, 4], giants: 0.5, subneptune: 0, hz: { temperate: 3, jungle: 0, ocean: 2, desert: 1, utopia: 0 } },
});
