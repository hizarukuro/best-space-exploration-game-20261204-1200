// actions.js — everything the player does while docked: survey a world (a day's work, and the
// find it turns up), and at a haven spend credits on fuel, provisions, repairs and the six
// upgrades. Every act writes to the ship's log, and a shard find raises the discovery banner
// the renderer shows. The win is checked in physics.dock; here we only fill the hold.

import { FIND_PAY, PRICES, SHARD_TOTAL, UPGRADES } from './config.js';
import { awardMedals, logEvent } from './state.js';

// Survey one world of the docked system. Costs a day, straight off the provision store —
// surveying is shore work, and shore work eats. Returns nothing; the log and banner tell it.
export function surveyPlanet(game, planet) {
  if (game.mode !== 'chart' || game.ship.docked === null) return;
  if (planet.surveyed) return;
  if (game.provisions <= 1) {
    logEvent(game, 'Too few provisions to land a survey party. Buy more at a haven.');
    return;
  }
  planet.surveyed = true;
  game.surveyedCount += 1;
  game.day += 1;
  game.provisions -= 1;

  const pay = FIND_PAY[planet.find];
  let headline;
  if (planet.find === 'shard') {
    game.shards += 1;
    headline = `ARCHIVE SHARD RECOVERED — ${game.shards} of ${SHARD_TOTAL}`;
    game.banner = { title: headline, sub: `${planet.name} kept a page of the Meridian Archive.`, until: game.time + 3.4 };
  } else if (planet.find === 'ice') {
    game.fuel = Math.min(game.fuelCap, game.fuel + pay.fuel);
    game.iceFound += 1;
    headline = `Fuel ice hauled aboard (+${pay.fuel} fuel)`;
  } else {
    if (planet.find === 'life') game.lifeFound += 1;
    headline = `${pay.label} on ${planet.name} (+${pay.credits}c)`;
  }
  game.credits += pay.credits;
  game.earnedFromFinds += pay.credits;
  logEvent(game, `Day ${game.day}: surveyed ${planet.name} — ${headline}.`);
  if (planet.find !== 'shard' && planet.find !== 'barren') {
    game.banner = { title: pay.label, sub: headline, until: game.time + 2.2 };
  }
  awardMedals(game);
}

// Haven trade: each lot is one button's worth, refused plainly when the hold or purse says no.
export function buyFuel(game) {
  const { n, cost } = PRICES.fuelLot;
  if (game.credits < cost) return logEvent(game, 'Not enough credits for fuel.');
  if (game.fuel + n > game.fuelCap) return logEvent(game, 'The tanks will not hold more fuel.');
  game.credits -= cost;
  game.fuel += n;
  logEvent(game, `Took on ${n} fuel (${cost}c).`);
}

export function buyProvisions(game) {
  const { n, cost } = PRICES.provLot;
  if (game.credits < cost) return logEvent(game, 'Not enough credits for provisions.');
  if (game.provisions + n > game.provisionsCap) return logEvent(game, 'The provision store is full.');
  game.credits -= cost;
  game.provisions += n;
  logEvent(game, `Took on ${n} provisions (${cost}c).`);
}

export function buyRepairs(game) {
  const { n, cost } = PRICES.repairLot;
  if (game.credits < cost) return logEvent(game, 'Not enough credits for repairs.');
  if (game.hull >= game.hullCap) return logEvent(game, 'The hull is already whole.');
  game.credits -= cost;
  game.hull = Math.min(game.hullCap, game.hull + n);
  logEvent(game, `Shipwrights patch the hull (+${n}, ${cost}c).`);
}

// Buy one upgrade by id. Two of them change the ship's very caps the moment they are fitted.
export function buyUpgrade(game, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up || game.upgrades[upgradeId]) return;
  if (game.credits < up.cost) return logEvent(game, `Not enough credits for the ${up.name}.`);
  game.credits -= up.cost;
  game.upgrades[upgradeId] = true;
  if (upgradeId === 'tanks') game.fuelCap = 160;
  if (upgradeId === 'vault') {
    game.provisionsCap = 90;
    game.provisions = Math.min(game.provisionsCap, game.provisions + 15);
  }
  if (upgradeId === 'plating') game.hullCap = 150;
  logEvent(game, `Fitted: ${up.name}. ${up.blurb}.`);
  awardMedals(game);
}
