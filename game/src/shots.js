// shots.js — the staged scenes behind the maker's screenshots (?shot=cover and friends in the
// URL, listed in shots.json). Each one takes a fresh game and plays it forward on paper —
// systems charted, worlds surveyed, stores spent — to a moment worth photographing: mid-flight
// for the cover, a shard coming up from a survey, the Archive delivered at the end. Nothing
// here invents game content; it only sets the same state honest play would reach.

import { FIND_PAY } from './config.js';
import { awardMedals, endVoyage } from './state.js';

// Mark every world of the given systems surveyed, and count the shards that honestly gives.
function surveySystems(game, ids) {
  for (const id of ids) {
    const sys = game.galaxy.systems[id];
    sys.charted = true;
    for (const planet of sys.planets) {
      if (planet.surveyed) continue;
      planet.surveyed = true;
      game.surveyedCount += 1;
      if (planet.find === 'shard') game.shards += 1;
      if (planet.find === 'life') game.lifeFound += 1;
      if (planet.find === 'ice') game.iceFound += 1;
    }
  }
}

function surveyPlanetById(game, systemId, planetIndex) {
  const planet = game.galaxy.systems[systemId].planets[planetIndex];
  if (planet.surveyed) return;
  planet.surveyed = true;
  game.surveyedCount += 1;
  if (planet.find === 'shard') game.shards += 1;
  if (planet.find === 'life') game.lifeFound += 1;
  if (planet.find === 'ice') game.iceFound += 1;
}

// The cover: day 23, fifteen systems charted, seven shards aboard, the Tern mid-flight for
// Salt Cathedral with her course line drawn and the wind combing past her sail.
function stageCover(game) {
  game.mode = 'chart';
  surveySystems(game, [0, 1, 2, 3, 4, 5, 6]);
  for (const id of [7, 8, 9, 10, 11, 12, 13, 14]) game.galaxy.systems[id].charted = true;
  surveyPlanetById(game, 8, 0);
  surveyPlanetById(game, 10, 0);
  surveyPlanetById(game, 11, 0);
  surveyPlanetById(game, 14, 0);
  game.day = 23;
  game.credits = 412;
  game.fuel = 64;
  game.provisions = 31;
  game.hull = 88;
  game.earnedFromFinds = 380;
  game.upgrades.scanner = true;
  const from = game.galaxy.systems[14];
  const to = game.galaxy.systems[15];
  game.ship.docked = null;
  game.ship.target = 15;
  // Poised mid-route at a cruising speed, on a point of the leg that clears every other star —
  // close enough to none of them that the live physics cannot dock her during the exposure.
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  let frac = 0.45;
  const clearAt = (f) => game.galaxy.systems.every((s) => s.id === 14 || s.id === 15
    || Math.hypot(s.x - (from.x + dx * f), s.y - (from.y + dy * f)) > 80);
  while (!clearAt(frac) && frac > 0.15) frac -= 0.05;
  game.ship.x = from.x + dx * frac;
  game.ship.y = from.y + dy * frac;
  game.ship.vx = (dx / len) * 58;
  game.ship.vy = (dy / len) * 58;
  game.ship.trail = [];
  for (let i = 13; i >= 1; i--) {
    game.ship.trail.push({
      x: game.ship.x - game.ship.vx * i * 0.11,
      y: game.ship.y - game.ship.vy * i * 0.11,
    });
  }
  awardMedals(game);
  game.log = [
    { day: 19, text: 'Charted Tidewater Prime: 3 worlds on the scope.' },
    { day: 20, text: 'Day 20: surveyed Tidewater Prime I — ARCHIVE SHARD RECOVERED — 6 of 12.' },
    { day: 21, text: 'Fitted: Deep Scanner. Survey finds shown before you dig.' },
    { day: 22, text: 'Charted The Choir: 3 worlds on the scope.' },
    { day: 23, text: 'Course set for Salt Cathedral.' },
  ];
}

// The survey shot: docked at Salt Cathedral, the shard just up, the banner still flying, and
// the Deep Scanner reading the worlds not yet dug.
function stageSurvey(game) {
  game.mode = 'chart';
  surveySystems(game, [0, 1, 2, 3, 4, 5, 6]);
  for (const id of [7, 8, 9, 10, 11, 12, 13, 14, 15]) game.galaxy.systems[id].charted = true;
  surveyPlanetById(game, 8, 0);
  surveyPlanetById(game, 10, 0);
  surveyPlanetById(game, 11, 0);
  surveyPlanetById(game, 14, 0);
  surveyPlanetById(game, 15, 0);   // the shard, just recovered; world II waits, scanner-read
  game.day = 31;
  game.credits = 520;
  game.fuel = 58;
  game.provisions = 26;
  game.hull = 92;
  game.earnedFromFinds = 455;
  game.upgrades.scanner = true;
  game.ship.docked = 15;
  const sys = game.galaxy.systems[15];
  game.ship.x = sys.x;
  game.ship.y = sys.y;
  game.banner = {
    title: 'ARCHIVE SHARD RECOVERED — 8 of 12',
    sub: 'Salt Cathedral I kept a page of the Meridian Archive.',
    until: game.time + 9999,
  };
  awardMedals(game);
  const unscanned = game.galaxy.systems[15].planets[1];
  game.log = [
    { day: 30, text: 'Charted Salt Cathedral: 2 worlds on the scope.' },
    { day: 31, text: 'Day 31: surveyed Salt Cathedral I — ARCHIVE SHARD RECOVERED — 8 of 12.' },
    { day: 31, text: `The Deep Scanner reads ${FIND_PAY[unscanned.find].label} on Salt Cathedral II.` },
  ];
}

// The end shot: the Archive delivered — the win screen with its stats and medals.
function stageEnd(game) {
  surveySystems(game, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
  for (const id of [17, 18, 20, 22]) surveyPlanetById(game, id, 0);   // the last four shards
  for (const id of [17, 18, 19, 20, 22]) game.galaxy.systems[id].charted = true;
  game.galaxy.systems[23].charted = true;
  game.day = 47;
  game.credits = 733;
  game.fuel = 37;
  game.provisions = 9;
  game.hull = 76;
  game.earnedFromFinds = 640;
  game.stormDays = 3;
  game.ship.docked = 23;
  const beacon = game.galaxy.systems[23];
  game.ship.x = beacon.x;
  game.ship.y = beacon.y;
  endVoyage(game, 'won', '');
}

export function applyShot(game, name) {
  if (name === 'cover') stageCover(game);
  else if (name === 'survey') stageSurvey(game);
  else if (name === 'end') stageEnd(game);
  // 'title' is the fresh game as it stands.
}
