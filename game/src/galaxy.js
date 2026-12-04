// galaxy.js — builds the Pale Reach: 24 star systems placed on the chart, 58 worlds dealt among
// them, a hidden find on every world (12 of them the lost Archive's shards), five nebula storms
// and the background starfield. Everything is dealt from one seed, so the chart never changes
// between loads, screenshots or runs of the hand-in program.

import {
  BEACON_SYSTEM, CHART, FIND_DECK, HAVEN_SYSTEMS, PLANETS_PER_SYSTEM,
  PLANET_KINDS, SHARD_SYSTEMS, START_SYSTEM, SYSTEM_NAMES,
} from './config.js';
import { rng } from './random.js';

export const GALAXY_SEED = 20261204;

const ROMAN = ['I', 'II', 'III'];

// Place the systems: the home haven low in the south-west, the Far Beacon high in the
// north-east, the rest scattered with a minimum separation so labels never collide.
function placeSystems(rand) {
  const pts = [{ x: 120, y: 596 }, null];
  pts[BEACON_SYSTEM] = { x: 1150, y: 168 };
  for (let i = 0; i < 24; i++) {
    if (pts[i]) continue;
    let best = null;
    for (let tries = 0; tries < 60; tries++) {
      const p = { x: rand.range(CHART.x0 + 20, CHART.x1 - 20), y: rand.range(CHART.y0 + 16, CHART.y1 - 16) };
      if (p.x < 540 && p.y > 624) continue;   // the ship's-log panel owns the south-west corner
      const dMin = Math.min(...pts.filter(Boolean).map((q) => Math.hypot(q.x - p.x, q.y - p.y)));
      if (dMin > 118) { best = p; break; }
      if (!best || dMin > best.dMin) best = { ...p, dMin };
    }
    pts[i] = best;
  }
  return pts;
}

// Deal the finds: fixed hands first (the home worlds teach the economy, the Beacon rewards the
// arrival), the twelve shards on their chosen systems, then the shuffled deck over the rest.
function dealFinds(rand, systems) {
  const deck = [];
  for (const [find, count] of Object.entries(FIND_DECK)) {
    for (let i = 0; i < count; i++) deck.push(find);
  }
  const shuffled = rand.shuffle(deck);
  let nextCard = 0;
  systems.forEach((sys, i) => {
    sys.planets.forEach((planet, j) => {
      if (i === START_SYSTEM) planet.find = j === 0 ? 'goods' : 'ice';
      else if (i === BEACON_SYSTEM) planet.find = j === 0 ? 'artifact' : 'life';
      else if (SHARD_SYSTEMS.includes(i) && j === 0) planet.find = 'shard';
      else planet.find = shuffled[nextCard++];
    });
  });
}

export function buildGalaxy() {
  const rand = rng(GALAXY_SEED);
  const positions = placeSystems(rand);
  const systems = SYSTEM_NAMES.map((name, i) => {
    const planets = [];
    for (let j = 0; j < PLANETS_PER_SYSTEM[i]; j++) {
      planets.push({
        id: `${i}-${j}`,
        name: `${name} ${ROMAN[j]}`,
        kind: PLANET_KINDS[rand.int(0, PLANET_KINDS.length - 1)],
        find: 'barren',
        surveyed: false,
        seed: rand.int(1, 99999),
      });
    }
    return {
      id: i,
      name,
      x: positions[i].x,
      y: positions[i].y,
      glow: rand.range(0.75, 1.3),          // how hard this star's wind blows
      hue: rand.pick(['#ffd98a', '#fff3d6', '#a8c8ff', '#ffb08a', '#e8f4ff']),
      haven: HAVEN_SYSTEMS.includes(i),
      beacon: i === BEACON_SYSTEM,
      home: i === START_SYSTEM,
      charted: false,
      planets,
    };
  });
  dealFinds(rand, systems);

  // Five nebula storms: soft ellipses the wind goes strange in, and hulls suffer.
  const nebulae = [];
  for (let i = 0; i < 5; i++) {
    nebulae.push({
      x: rand.range(220, 1080), y: rand.range(200, 660),
      rx: rand.range(110, 190), ry: rand.range(64, 110),
      hue: rand.pick(['124,77,255', '0,176,196', '255,110,80', '90,140,255', '200,80,160']),
    });
  }

  // The painted sky behind the chart: two depths of star, the far ones dimmer and smaller.
  const sky = rng(777);
  const stars = [];
  for (let i = 0; i < 240; i++) {
    stars.push({ x: sky.range(0, 1280), y: sky.range(0, 800), r: sky.range(0.5, 1.3), tw: sky.range(0, 6.28), far: true });
  }
  for (let i = 0; i < 110; i++) {
    stars.push({ x: sky.range(0, 1280), y: sky.range(0, 800), r: sky.range(1.1, 2.1), tw: sky.range(0, 6.28), far: false });
  }
  return { systems, nebulae, stars };
}

// Is a point inside any nebula? Storms are where the sailing costs hull.
export function inNebula(galaxy, x, y) {
  return galaxy.nebulae.some((n) => {
    const dx = (x - n.x) / n.rx;
    const dy = (y - n.y) / n.ry;
    return dx * dx + dy * dy < 1;
  });
}

// The counts the title promises, counted from the built galaxy so they can be checked, not hoped.
export function galaxyCounts(galaxy) {
  const planets = galaxy.systems.reduce((n, s) => n + s.planets.length, 0);
  const shards = galaxy.systems.reduce((n, s) => n + s.planets.filter((p) => p.find === 'shard').length, 0);
  return { systems: galaxy.systems.length, planets, shards, havens: galaxy.systems.filter((s) => s.haven).length };
}
