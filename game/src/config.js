// config.js — every fixed number and name list of STARLIGHT TACK lives here: the chart's size,
// the ship's starting stores, the 24 system names, how many worlds each system holds, the eight
// kinds of world, the six ship upgrades and the twelve medals. Other files read these and keep
// no constants of their own, so the game's promises (24 systems, 58 worlds, 12 shards) are
// counted from this one place.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// The chart: systems are placed inside this rectangle of the canvas.
export const CHART = { x0: 46, y0: 118, x1: 1234, y1: 748 };

export const VOYAGE_DAYS = 60;      // the log's day counter runs to this and no further
export const DAY_SECONDS = 2.0;     // one day passes per this many seconds under sail
export const START_SYSTEM = 0;      // Port Meridian
export const BEACON_SYSTEM = 23;    // The Far Beacon, the goal

export const START_STORES = {
  fuel: 100, fuelCap: 100,
  provisions: 40, provisionsCap: 60,
  credits: 60,
  hull: 100, hullCap: 100,
};

// 24 systems, in chart order. Index 0 is the home haven, 23 is the Far Beacon.
export const SYSTEM_NAMES = [
  'Port Meridian', "Velis", 'Cormorant Deep', "The Widow's Lamp",
  'Kestrel Shoal', 'Umbral Verge', "Saint Swithin's Star", 'Brinehaven',
  'Gullwing', 'The Long Shoal', 'Marrow Deep', 'Tidewater Prime',
  'Lantern Waste', "Pilgrim's Rest", 'The Choir', 'Salt Cathedral',
  'Nine Bells', 'The Drowned Atlas', 'Foxglove Drift', 'Port Sorrow',
  'The Moth Garden', 'Anchorite', 'Weatherly', 'The Far Beacon',
];

// The havens sell fuel, provisions, repairs and upgrades. Port Meridian is one.
export const HAVEN_SYSTEMS = [0, 7, 13, 19];

// Worlds per system, in the same order: the counts sum to 58.
export const PLANETS_PER_SYSTEM = [
  2, 3, 2, 3, 2, 2, 3, 2, 2, 3, 2, 3,
  2, 2, 3, 2, 3, 3, 2, 2, 3, 3, 2, 2,
];

// Systems that hide one archive shard each on their first world: twelve, spread over the chart.
export const SHARD_SYSTEMS = [2, 4, 6, 8, 10, 11, 14, 15, 17, 18, 20, 22];
export const SHARD_TOTAL = 12;

// What a survey can find, and what each find pays. Counts are the exact deck the galaxy deals:
// 12 shards, 8 artifacts, 7 life signs, 6 ice, 9 goods, 16 barren — 58 worlds in all.
export const FIND_DECK = { artifact: 7, life: 6, ice: 5, goods: 8, barren: 16 };
export const FIND_PAY = {
  shard:    { label: 'ARCHIVE SHARD', credits: 40 },
  artifact: { label: 'PRECURSOR ARTIFACT', credits: 115 },
  life:     { label: 'LIFE SIGN', credits: 60 },
  ice:      { label: 'FUEL ICE', credits: 0, fuel: 30 },
  goods:    { label: 'TRADE GOODS', credits: 48 },
  barren:   { label: 'CHART DATA', credits: 12 },
};

// The eight kinds of world, each with the colours the renderer paints it in.
export const PLANET_KINDS = [
  { id: 'ocean',   name: 'Ocean',   sea: '#2e7fd9', land: '#7fd4a8' },
  { id: 'jungle',  name: 'Jungle',  sea: '#1d5c38', land: '#69b84d' },
  { id: 'desert',  name: 'Desert',  sea: '#c9973f', land: '#eed188' },
  { id: 'ice',     name: 'Ice',     sea: '#bfe6f2', land: '#ffffff' },
  { id: 'lava',    name: 'Lava',    sea: '#3a1410', land: '#ff7a33' },
  { id: 'crystal', name: 'Crystal', sea: '#5b3a8c', land: '#d9b8ff' },
  { id: 'gas',     name: 'Gas Giant', sea: '#c96f9e', land: '#f2c4da' },
  { id: 'barren',  name: 'Barren',  sea: '#6e6a61', land: '#a49e90' },
];

// Six upgrades, bought once each at a haven.
export const UPGRADES = [
  { id: 'sailcloth', name: 'Reinforced Sailcloth', cost: 120, blurb: 'Stellar wind power +40%' },
  { id: 'thruster',  name: 'Ion Thruster',         cost: 140, blurb: 'Thruster power +60%' },
  { id: 'scanner',   name: 'Deep Scanner',         cost: 110, blurb: 'Survey finds shown before you dig' },
  { id: 'tanks',     name: 'Long Tanks',           cost: 100, blurb: 'Fuel capacity 100 to 160' },
  { id: 'vault',     name: 'Provision Vault',      cost: 100, blurb: 'Provisions capacity 60 to 90, +15 now' },
  { id: 'plating',   name: 'Aegis Plating',        cost: 130, blurb: 'Hull 100 to 150, storm damage halved' },
];

// Twelve medals, earned over a voyage and shown on the end screen.
export const MEDALS = [
  { id: 'first-light',   name: 'First Light',    blurb: 'Survey your first world' },
  { id: 'shardbearer',   name: 'Shardbearer',    blurb: 'Recover 1 archive shard' },
  { id: 'archivist',     name: 'Archivist',      blurb: 'Recover 6 archive shards' },
  { id: 'whole-archive', name: 'The Whole Archive', blurb: 'Recover all 12 shards' },
  { id: 'cartographer',  name: 'Cartographer',   blurb: 'Chart 12 systems' },
  { id: 'deep-reach',    name: 'Deep Reach',     blurb: 'Chart all 24 systems' },
  { id: 'first-contact', name: 'First Contact',  blurb: 'Find a first life sign' },
  { id: 'xenobiologist', name: 'Xenobiologist',  blurb: 'Find 5 life signs' },
  { id: 'ice-hauler',    name: 'Ice Hauler',     blurb: 'Haul 3 lots of fuel ice' },
  { id: 'free-trader',   name: 'Free Trader',    blurb: 'Earn 600 credits from finds' },
  { id: 'storm-rider',   name: 'Storm Rider',    blurb: 'Endure 3 storm days in the nebulae' },
  { id: 'homeward',      name: 'Homeward',       blurb: 'Deliver the Archive to the Far Beacon' },
];

// Haven prices: fuel and provisions by the lot, repairs by the plate.
export const PRICES = { fuelLot: { n: 10, cost: 20 }, provLot: { n: 10, cost: 30 }, repairLot: { n: 20, cost: 40 } };
