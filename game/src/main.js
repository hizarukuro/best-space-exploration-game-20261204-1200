// main.js — the boot and the heartbeat. It makes the game, reads the URL (a ?shot= scene is
// staged for the maker's screenshots), wires the input to the game's verbs, and runs the
// frame loop: sail the ship while she is under way, then draw the frame the renderer composes.

import { buyFuel, buyProvisions, buyRepairs, buyUpgrade, surveyPlanet } from './actions.js';
import { attachInput, keys } from './input.js';
import { setCourse, stepShip, windAt } from './physics.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';
import { newGame } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const game = newGame();
const params = new URLSearchParams(location.search);
if (params.get('shot')) applyShot(game, params.get('shot'));

// The playtest's handle: the whole state, readable from the console or a script.
window.__tack = game;

function restart() {
  const fresh = newGame();
  Object.assign(game, fresh);
  game.mode = 'chart';
}

function dispatch(action) {
  switch (action.kind) {
    case 'start': game.mode = 'chart'; break;
    case 'confirm': if (game.mode === 'title') game.mode = 'chart'; break;
    case 'restart': restart(); break;
    case 'system': setCourse(game, action.id); break;
    case 'survey': surveyPlanet(game, action.planet); break;
    case 'buy-fuel': buyFuel(game); break;
    case 'buy-prov': buyProvisions(game); break;
    case 'buy-repair': buyRepairs(game); break;
    case 'buy-upgrade': buyUpgrade(game, action.id); break;
  }
}

attachInput(canvas, dispatch);

let last = performance.now();
let lastLogLength = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  if (game.mode === 'chart') stepShip(game, dt, keys);
  draw(ctx, game, windAt);
  if (game.log.length !== lastLogLength) {
    lastLogLength = game.log.length;
    const latest = game.log[game.log.length - 1];
    if (latest && status) status.textContent = `Day ${latest.day}: ${latest.text}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
