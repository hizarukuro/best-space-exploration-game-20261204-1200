// state.js — one voyage's whole state in a single object the other files share: the ship (place,
// velocity, stores), the clock, the finds tallied so far, the medals earned and the ship's log.
// Nothing here draws or decides physics; it holds the truth the renderer shows and the actions
// change, and it knows how a score is counted when a voyage ends.

import { MEDALS, START_STORES, START_SYSTEM, VOYAGE_DAYS } from './config.js';
import { buildGalaxy } from './galaxy.js';

export function newGame() {
  const galaxy = buildGalaxy();
  const home = galaxy.systems[START_SYSTEM];
  home.charted = true;
  const game = {
    mode: 'title',            // title | chart | won | lost
    galaxy,
    time: 0,                  // seconds since the voyage began (drives twinkle and pulses)
    day: 1,
    dayClock: 0,              // seconds of sailing banked toward the next day
    ship: {
      x: home.x, y: home.y, vx: 0, vy: 0,
      target: null,           // system id the autopilot is sailing to, or null
      docked: START_SYSTEM,   // system id the ship is docked at, or null under sail
      justLeft: null,         // the system just departed, not dockable again until clear of it
      trail: [],              // recent positions, drawn as afterimage ghosts
      thrusting: false,
    },
    ...structuredClone(START_STORES),
    shards: 0,
    surveyedCount: 0,
    earnedFromFinds: 0,
    lifeFound: 0,
    iceFound: 0,
    stormDays: 0,
    upgrades: {},             // upgrade id -> true once bought
    medals: {},               // medal id -> true once earned
    log: [],                  // {day, text} newest last; the panel shows the last five
    banner: null,             // {title, sub, until} a transient discovery banner
    loseReason: '',
    finalScore: 0,
  };
  logEvent(game, 'The SV Tern leaves Port Meridian. The Archive is scattered; the Beacon waits.');
  return game;
}

export function logEvent(game, text) {
  game.log.push({ day: game.day, text });
  if (game.log.length > 40) game.log.shift();
}

export function chartedCount(game) {
  return game.galaxy.systems.filter((s) => s.charted).length;
}

// Medals are checked after every change that could earn one; each is announced in the log once.
export function awardMedals(game) {
  const has = (id) => game.medals[id];
  const give = (id) => {
    if (has(id)) return;
    game.medals[id] = true;
    const medal = MEDALS.find((m) => m.id === id);
    logEvent(game, `Medal earned: ${medal.name}.`);
  };
  if (game.surveyedCount >= 1) give('first-light');
  if (game.shards >= 1) give('shardbearer');
  if (game.shards >= 6) give('archivist');
  if (game.shards >= 12) give('whole-archive');
  if (chartedCount(game) >= 12) give('cartographer');
  if (chartedCount(game) >= 24) give('deep-reach');
  if (game.lifeFound >= 1) give('first-contact');
  if (game.lifeFound >= 5) give('xenobiologist');
  if (game.iceFound >= 3) give('ice-hauler');
  if (game.earnedFromFinds >= 600) give('free-trader');
  if (game.stormDays >= 3) give('storm-rider');
  if (game.mode === 'won') give('homeward');
}

export function medalCount(game) {
  return Object.keys(game.medals).length;
}

// The score an end screen shows: the voyage's finds, charts and medals, priced.
export function score(game) {
  return game.credits
    + game.shards * 150
    + chartedCount(game) * 40
    + game.surveyedCount * 15
    + medalCount(game) * 50;
}

export function endVoyage(game, mode, reason) {
  game.mode = mode;
  game.loseReason = reason;
  game.finalScore = score(game);
  awardMedals(game);
  game.finalScore = score(game);
}

export function daysLeft(game) {
  return Math.max(0, VOYAGE_DAYS - game.day + 1);
}
