// physics.js — the sailing itself. Every star blows a wind straight out from itself, and the
// Tern's sail turns that wind into motion: downwind she flies, upwind she crawls and the
// thruster must pay the difference in fuel. This file owns the wind field, the ship's step
// (autopilot steering, manual thrust, drag, docking) and the day clock that sailing runs down:
// provisions burn a day at a time, and a day inside a nebula costs hull.

import { DAY_SECONDS, VOYAGE_DAYS } from './config.js';
import { inNebula } from './galaxy.js';
import { awardMedals, endVoyage, logEvent } from './state.js';

const WIND_RADIUS = 320;      // a star's wind reaches this far
const WIND_POWER = 30;        // acceleration at a star's heart, before its glow
const CRUISE_SPEED = 96;      // the autopilot's preferred speed, units a second
const DOCK_RADIUS = 26;

// The wind at a point: every star in reach pushes away from itself, stronger near its heart.
export function windAt(game, x, y) {
  let ax = 0;
  let ay = 0;
  const sailBonus = game.upgrades.sailcloth ? 1.4 : 1.0;
  for (const s of game.galaxy.systems) {
    const dx = x - s.x;
    const dy = y - s.y;
    const d = Math.hypot(dx, dy);
    if (d < 4 || d > WIND_RADIUS) continue;
    const fall = 1 - d / WIND_RADIUS;
    const mag = WIND_POWER * s.glow * fall * fall * sailBonus;
    ax += (dx / d) * mag;
    ay += (dy / d) * mag;
  }
  return { ax, ay };
}

export function setCourse(game, systemId) {
  if (game.mode !== 'chart') return;
  if (game.ship.docked === systemId) return;
  game.ship.target = systemId;
  game.ship.justLeft = game.ship.docked;
  game.ship.docked = null;
  const sys = game.galaxy.systems[systemId];
  logEvent(game, `Course set for ${sys.name}.`);
}

// One day of the voyage passes: provisions burn, nebulae bite, and the two ways to lose arrive.
function passDay(game) {
  game.day += 1;
  game.provisions -= 1;
  const ship = game.ship;
  if (inNebula(game.galaxy, ship.x, ship.y)) {
    const bite = game.upgrades.plating ? 1 : 3;
    game.hull -= bite;
    game.stormDays += 1;
    logEvent(game, `Day ${game.day}: the nebula worries the hull (-${bite}). Provisions ${game.provisions}.`);
  }
  awardMedals(game);
  if (game.provisions <= 0) {
    endVoyage(game, 'lost', 'The provisions ran out under sail. The Tern drifts, her log unfinished.');
  } else if (game.hull <= 0) {
    endVoyage(game, 'lost', 'The nebula storms worried the hull to nothing. The Tern breaks up in the dark.');
  } else if (game.day > VOYAGE_DAYS) {
    endVoyage(game, 'lost', 'Sixty days gone. The season turns, the Beacon dims, and the Tern must run for home.');
  }
}

// Advance the ship one step. keys is the input file's held-key set, for manual thruster burns.
export function stepShip(game, dt, keys) {
  const ship = game.ship;
  ship.thrusting = false;
  if (game.mode !== 'chart' || ship.docked !== null) return;

  const wind = windAt(game, ship.x, ship.y);
  let ax = wind.ax;
  let ay = wind.ay;

  const thrustPower = game.upgrades.thruster ? 118 : 74;
  let burn = 0;

  // The autopilot steers for the target: it asks for the velocity that closes the gap, and the
  // thruster supplies as much of the difference as it can — upwind legs burn the most fuel.
  if (ship.target !== null) {
    const t = game.galaxy.systems[ship.target];
    const dx = t.x - ship.x;
    const dy = t.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < DOCK_RADIUS) { dock(game, ship.target); return; }
    const slow = Math.min(1, d / 130);            // ease off on approach
    const wantVx = (dx / d) * CRUISE_SPEED * (0.35 + 0.65 * slow);
    const wantVy = (dy / d) * CRUISE_SPEED * (0.35 + 0.65 * slow);
    const needX = (wantVx - ship.vx) * 1.6;
    const needY = (wantVy - ship.vy) * 1.6;
    const need = Math.hypot(needX, needY);
    if (need > 2 && game.fuel > 0) {
      const use = Math.min(need, thrustPower);
      ax += (needX / need) * use;
      ay += (needY / need) * use;
      burn = use * 0.055;
      ship.thrusting = true;
    }
    if (keys.brake && game.fuel > 0) {            // space: burn to kill velocity
      ax += -ship.vx * 2.2;
      ay += -ship.vy * 2.2;
      burn += Math.hypot(ship.vx, ship.vy) * 0.05;
      ship.thrusting = true;
    }
  }

  // Manual burns: arrow keys or WASD shove the ship directly, at the same fuel price.
  const manual = { x: (keys.right ? 1 : 0) - (keys.left ? 1 : 0), y: (keys.down ? 1 : 0) - (keys.up ? 1 : 0) };
  if ((manual.x || manual.y) && game.fuel > 0) {
    ax += manual.x * thrustPower;
    ay += manual.y * thrustPower;
    burn += thrustPower * 0.05;
    ship.thrusting = true;
  }

  game.fuel = Math.max(0, game.fuel - burn * dt);
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const drag = Math.max(0, 1 - 0.1 * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 168) { ship.vx = (ship.vx / speed) * 168; ship.vy = (ship.vy / speed) * 168; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(14, Math.min(1266, ship.x));
  ship.y = Math.max(96, Math.min(786, ship.y));

  // Afterimage ghosts: where she was, a breath ago, fading behind her.
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 14) ship.trail.shift();

  // Sailing into a system's heart docks there and charts it: the course's target always, and
  // any system at all when she drifts targetless under manual thrust — but never the one just
  // left, whose heart the ship is still inside on her first frames out, and never a bystander
  // star she is merely passing on a set course.
  for (const s of game.galaxy.systems) {
    const d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (s.id === ship.justLeft) {
      if (d >= 44) ship.justLeft = null;
      continue;
    }
    if (d < 22 && (ship.target === null || s.id === ship.target)) { dock(game, s.id); return; }
  }

  // The clock only runs under sail: docked days are spent by the surveyor's hand, not the wind.
  game.dayClock += dt;
  while (game.dayClock >= DAY_SECONDS && game.mode === 'chart') {
    game.dayClock -= DAY_SECONDS;
    passDay(game);
  }
}

// Arrive: chart the system, stop the ship, and open its panel (the renderer reads `docked`).
export function dock(game, systemId) {
  const ship = game.ship;
  const sys = game.galaxy.systems[systemId];
  ship.x = sys.x;
  ship.y = sys.y;
  ship.vx = 0;
  ship.vy = 0;
  ship.target = null;
  ship.docked = systemId;
  ship.justLeft = null;
  ship.trail = [];
  if (!sys.charted) {
    sys.charted = true;
    logEvent(game, `Charted ${sys.name}: ${sys.planets.length} worlds on the scope.`);
  }
  awardMedals(game);
  // The voyage is won the moment she docks at the Far Beacon with the whole Archive aboard.
  if (sys.beacon && game.shards >= 12) {
    endVoyage(game, 'won', '');
  }
}
