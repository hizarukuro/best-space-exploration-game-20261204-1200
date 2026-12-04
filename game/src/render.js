// render.js — everything the player sees, drawn on one canvas: the star chart with its route
// web and nebulae, the sail-ship with her wind ribbons and afterimages, the HUD of real stores
// (day, provisions, fuel, hull, credits, shards, systems charted), the ship's log, the docked
// system's survey panel and haven shop, and the title and end screens. Drawing also registers
// the click hot-zones (exported as `hot`) that input.js dispatches — what you see is what you
// can click, because both come from the same pass.

import {
  CANVAS_H, CANVAS_W, MEDALS, PRICES, SHARD_TOTAL, UPGRADES, VOYAGE_DAYS,
} from './config.js';
import { FIND_PAY } from './config.js';
import { chartedCount, daysLeft, medalCount } from './state.js';

export const hot = [];

const INK = '#e8ecf8';
const DIM = '#93a0c4';
const GOLD = '#ffd166';
const PANEL = 'rgba(10, 16, 36, 0.88)';
const PANEL_EDGE = 'rgba(140, 170, 255, 0.35)';

function panel(ctx, x, y, w, h, r = 10) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function button(ctx, x, y, w, h, label, action, opts = {}) {
  const { disabled = false, font = 'bold 13px Verdana, sans-serif', fill = null } = opts;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.fillStyle = disabled ? 'rgba(60,70,100,0.5)' : (fill ?? 'rgba(46, 84, 160, 0.85)');
  ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(120,130,160,0.4)' : 'rgba(170,200,255,0.7)';
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 4.5, font, disabled ? '#8a93ad' : '#ffffff', 'center');
  if (!disabled) hot.push({ x, y, w, h, action });
}

// ---------------------------------------------------------------- the sky and the chart

function drawSky(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, '#0a1030');
  grad.addColorStop(0.55, '#070d24');
  grad.addColorStop(1, '#04060f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  for (const s of game.galaxy.stars) {
    const tw = 0.55 + 0.45 * Math.sin(game.time * (s.far ? 0.7 : 1.6) + s.tw);
    ctx.globalAlpha = (s.far ? 0.5 : 0.9) * tw;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, game, labels = true) {
  for (const n of game.galaxy.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 8, n.x, n.y, n.rx);
    g.addColorStop(0, `rgba(${n.hue},0.30)`);
    g.addColorStop(0.7, `rgba(${n.hue},0.13)`);
    g.addColorStop(1, `rgba(${n.hue},0)`);
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.scale(1, n.ry / n.rx);
    ctx.translate(-n.x, -n.y);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.rx, 0, 6.2832);
    ctx.fill();
    ctx.restore();
    if (labels) text(ctx, 'NEBULA', n.x, n.y + 4, 'bold 11px Verdana, sans-serif', `rgba(230,225,255,0.5)`, 'center');
  }
}

function drawRouteWeb(ctx, game) {
  const systems = game.galaxy.systems;
  ctx.strokeStyle = 'rgba(130, 170, 255, 0.20)';
  ctx.lineWidth = 1.5;
  for (const a of systems) {
    if (!a.charted) continue;
    for (const b of systems) {
      if (!b.charted || b.id <= a.id) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) < 305) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }
}

function drawSystem(ctx, game, sys) {
  const pulse = sys.beacon ? 1 + 0.18 * Math.sin(game.time * 2.4) : 1;
  // glow
  const g = ctx.createRadialGradient(sys.x, sys.y, 1, sys.x, sys.y, 30 * pulse);
  g.addColorStop(0, sys.charted || sys.beacon ? 'rgba(255,240,200,0.85)' : 'rgba(190,200,230,0.5)');
  g.addColorStop(0.35, 'rgba(255,220,150,0.18)');
  g.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sys.x, sys.y, 30 * pulse, 0, 6.2832);
  ctx.fill();
  // core
  ctx.fillStyle = sys.hue;
  ctx.beginPath();
  ctx.arc(sys.x, sys.y, sys.beacon ? 7 : 5.5, 0, 6.2832);
  ctx.fill();
  // orbit ring with its worlds as dots — the count is the system's planet count
  ctx.strokeStyle = 'rgba(200,215,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sys.x, sys.y, 13, 0, 6.2832);
  ctx.stroke();
  sys.planets.forEach((p, j) => {
    const a = (j / sys.planets.length) * 6.2832 + 0.7;
    ctx.fillStyle = p.surveyed ? GOLD : p.kind.sea;
    ctx.beginPath();
    ctx.arc(sys.x + Math.cos(a) * 13, sys.y + Math.sin(a) * 13, 2.4, 0, 6.2832);
    ctx.fill();
  });
  if (sys.beacon) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
    ctx.lineWidth = 2;
    const r = 21 + 3 * Math.sin(game.time * 2.4);
    ctx.beginPath();
    ctx.arc(sys.x, sys.y, r, 0, 6.2832);
    ctx.stroke();
    ctx.save();
    ctx.translate(sys.x, sys.y - 30);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = GOLD;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }
  if (sys.haven) {
    text(ctx, 'HAVEN', sys.x, sys.y - 22, 'bold 9px Verdana, sans-serif', '#7fd4a8', 'center');
  }
  // Every star's name is on the chart — what a visit adds is its worlds' surveys, not its name.
  text(ctx, sys.name, sys.x, sys.y + 30, sys.charted || sys.beacon ? 'bold 12px Verdana, sans-serif' : '11px Verdana, sans-serif',
    sys.charted || sys.beacon ? INK : 'rgba(147,160,196,0.8)', 'center');
  hot.push({ x: sys.x - 26, y: sys.y - 26, w: 52, h: 56, action: { kind: 'system', id: sys.id } });
}

// Wind ribbons: particles born around the ship and carried by the wind field itself, so the
// drift you feel is the drift you see. Visual only; kept here, never in the game state.
const motes = [];
function drawWind(ctx, game) {
  const ship = game.ship;
  while (motes.length < 42) {
    motes.push({ x: ship.x + (Math.random() - 0.5) * 560, y: ship.y + (Math.random() - 0.5) * 400, life: 0 });
  }
  // physics is imported lazily through a global the main loop sets, to keep render self-contained
  const windAt = drawWind.field;
  if (!windAt) return;
  for (const m of motes) {
    const w = windAt(game, m.x, m.y);
    m.x += w.ax * 0.09 + ship.vx * 0.12;
    m.y += w.ay * 0.09 + ship.vy * 0.12;
    m.life += 1;
    const d = Math.hypot(m.x - ship.x, m.y - ship.y);
    if (m.life > 130 || d > 430) {
      m.x = ship.x + (Math.random() - 0.5) * 560;
      m.y = ship.y + (Math.random() - 0.5) * 400;
      m.life = 0;
    }
    const sp = Math.hypot(w.ax, w.ay);
    if (sp < 1.5) continue;
    ctx.strokeStyle = 'rgba(170, 220, 255, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.x - (w.ax / sp) * 11, m.y - (w.ay / sp) * 11);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- the ship

let lastHeading = -0.9;
function drawShip(ctx, game) {
  const ship = game.ship;
  // afterimage ghosts along the trail
  ship.trail.forEach((p, i) => {
    const a = (i / ship.trail.length) * 0.22;
    drawSail(ctx, p.x, p.y, lastHeading, a, game.time);
  });
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 4) lastHeading = Math.atan2(ship.vy, ship.vx);
  // dashed course line to the target
  if (ship.target !== null) {
    const t = game.galaxy.systems[ship.target];
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.setLineDash([6, 7]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawSail(ctx, ship.x, ship.y, lastHeading, 1, game.time);
  if (ship.thrusting) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(lastHeading);
    const flick = 8 + Math.random() * 6;
    ctx.fillStyle = 'rgba(120, 220, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-13, -3.4);
    ctx.lineTo(-13 - flick, 0);
    ctx.lineTo(-13, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// The Tern herself: a slim hull and one great sail, tilted as she runs. alpha < 1 draws a ghost.
function drawSail(ctx, x, y, heading, alpha, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.globalAlpha = alpha;
  // sail: a tall curved wing above the mast, gold in the starlight
  const billow = 5 + Math.sin(time * 2.1) * 1.4;
  const grad = ctx.createLinearGradient(0, -34, 0, 4);
  grad.addColorStop(0, 'rgba(255, 224, 138, 0.98)');
  grad.addColorStop(1, 'rgba(240, 165, 60, 0.92)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(2, 2);
  ctx.quadraticCurveTo(10 + billow, -18, 3, -36);
  ctx.quadraticCurveTo(-5, -18, -3, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 70, 10, 0.8)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // a smaller jib forward
  ctx.fillStyle = 'rgba(255, 240, 190, 0.9)';
  ctx.beginPath();
  ctx.moveTo(5, 1);
  ctx.quadraticCurveTo(13, -10, 15, -20);
  ctx.quadraticCurveTo(8, -8, 4, 0);
  ctx.closePath();
  ctx.fill();
  // hull: a pale dart with a teal keel line
  ctx.fillStyle = '#dfe7f5';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.quadraticCurveTo(6, -4.6, -12, -3.6);
  ctx.quadraticCurveTo(-15, 0, -12, 3.6);
  ctx.quadraticCurveTo(6, 4.6, 16, 0);
  ctx.fill();
  ctx.strokeStyle = '#2e8fa3';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-12, 3.2);
  ctx.quadraticCurveTo(4, 5.4, 15, 0.6);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- HUD, log, banner

function drawHud(ctx, game) {
  panel(ctx, 0, -8, CANVAS_W, 108, 0);
  text(ctx, 'STARLIGHT TACK', 18, 34, 'bold 21px Georgia, serif', GOLD);
  text(ctx, 'SV Tern · survey sloop', 18, 54, '11px Verdana, sans-serif', DIM);
  const stat = (x, label, value, color = INK) => {
    text(ctx, label, x, 24, 'bold 10px Verdana, sans-serif', DIM);
    text(ctx, value, x, 50, 'bold 23px Verdana, sans-serif', color);
  };
  stat(238, 'DAY', `${game.day} / ${VOYAGE_DAYS}`, daysLeft(game) <= 10 ? '#ff9d7a' : INK);
  stat(348, 'PROVISIONS', `${Math.max(0, game.provisions)}`, game.provisions <= 8 ? '#ff9d7a' : INK);
  stat(478, 'CREDITS', `${game.credits}c`);
  stat(588, 'SHARDS', `${game.shards} / ${SHARD_TOTAL}`, GOLD);
  stat(706, 'CHARTED', `${chartedCount(game)} / 24`);
  // fuel and hull as bars with numbers — the two figures a route is decided on
  const bar = (x, label, value, cap, color) => {
    text(ctx, label, x, 24, 'bold 10px Verdana, sans-serif', DIM);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.beginPath(); ctx.roundRect(x, 32, 118, 15, 6); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, 32, Math.max(4, 118 * Math.max(0, value) / cap), 15, 6); ctx.fill();
    text(ctx, `${Math.ceil(Math.max(0, value))}`, x + 126, 45, 'bold 16px Verdana, sans-serif', INK);
  };
  bar(838, 'FUEL', game.fuel, game.fuelCap, '#6fd3e7');
  bar(1030, 'HULL', game.hull, game.hullCap, game.hull <= 30 ? '#ff9d7a' : '#8fe388');
  // the objective line, and the controls, on the second row
  const toGo = SHARD_TOTAL - game.shards;
  text(ctx, toGo > 0
    ? `RECOVER THE ARCHIVE — ${toGo} shard${toGo === 1 ? '' : 's'} still lost. Carry all 12 to The Far Beacon.`
    : 'THE ARCHIVE IS WHOLE — sail for The Far Beacon, north-east, and deliver it.',
    18, 84, 'bold 14px Verdana, sans-serif', '#cfe0ff');
  text(ctx, game.ship.docked !== null ? 'Docked — survey from the panel, or click a star to sail'
    : 'Click a star to set course · WASD/arrows thrust · Space brakes',
    1262, 84, '12px Verdana, sans-serif', DIM, 'right');
}

function drawLog(ctx, game) {
  panel(ctx, 14, 656, 486, 130);
  text(ctx, "SHIP'S LOG", 28, 680, 'bold 12px Verdana, sans-serif', GOLD);
  text(ctx, `MEDALS ${medalCount(game)} / ${MEDALS.length}`, 486, 680, 'bold 12px Verdana, sans-serif', DIM, 'right');
  const rows = game.log.slice(-5);
  rows.forEach((entry, i) => {
    text(ctx, `Day ${entry.day} — ${entry.text}`, 28, 702 + i * 16, '12px Verdana, sans-serif',
      i === rows.length - 1 ? INK : DIM);
  });
}

function drawBanner(ctx, game) {
  if (!game.banner || game.time > game.banner.until) return;
  const w = 560;
  // When the docked panel is open it owns the right side; the banner centres on what is left.
  const centre = game.ship.docked !== null && game.mode === 'chart' ? 436 : CANVAS_W / 2;
  panel(ctx, centre - w / 2, 116, w, 58, 12);
  text(ctx, game.banner.title, centre, 142, 'bold 19px Verdana, sans-serif', GOLD, 'center');
  text(ctx, game.banner.sub, centre, 163, '12.5px Verdana, sans-serif', INK, 'center');
}

// ---------------------------------------------------------------- the docked panel

function drawPlanetPortrait(ctx, planet, cx, cy, r) {
  const { sea, land } = planet.kind;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 6.2832);
  ctx.clip();
  ctx.fillStyle = sea;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = land;
  const s = planet.seed;
  for (let i = 0; i < 4; i++) {
    const bx = cx + Math.sin(s * (i + 3)) * r * 0.55;
    const by = cy + Math.cos(s * (i + 5)) * r * 0.5;
    ctx.beginPath();
    ctx.ellipse(bx, by, r * (0.28 + (i % 3) * 0.1), r * 0.2, s + i, 0, 6.2832);
    ctx.fill();
  }
  const shade = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  shade.addColorStop(0, 'rgba(255,255,255,0.28)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(0,0,20,0.35)');
  ctx.fillStyle = shade;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(220,230,255,0.5)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 6.2832);
  ctx.stroke();
}

function drawDockedPanel(ctx, game) {
  const sys = game.galaxy.systems[game.ship.docked];
  const x = 872;
  const w = 392;
  panel(ctx, x, 110, w, 600);
  text(ctx, sys.name.toUpperCase(), x + 18, 140, 'bold 19px Georgia, serif', GOLD);
  text(ctx, sys.haven ? 'Haven — trade, repairs, upgrades' : sys.beacon ? 'The goal. The Archive is weighed here.' : 'Survey anchorage — a day a world', x + 18, 160, '12px Verdana, sans-serif', DIM);
  let y = 176;
  for (const planet of sys.planets) {
    drawPlanetPortrait(ctx, planet, x + 34, y + 22, 19);
    text(ctx, planet.name, x + 62, y + 16, 'bold 13.5px Verdana, sans-serif', INK);
    text(ctx, planet.kind.name, x + 62, y + 33, '11.5px Verdana, sans-serif', DIM);
    if (planet.surveyed) {
      const pay = FIND_PAY[planet.find];
      text(ctx, planet.find === 'shard' ? '✦ ARCHIVE SHARD' : pay.label, x + w - 18, y + 25,
        'bold 12px Verdana, sans-serif', planet.find === 'shard' ? GOLD : '#8fe388', 'right');
    } else {
      if (game.upgrades.scanner) {
        text(ctx, `scope reads: ${FIND_PAY[planet.find].label}`, x + 62, y + 48, '11px Verdana, sans-serif', '#6fd3e7');
      }
      button(ctx, x + w - 128, y + 8, 110, 30, 'SURVEY · 1 day', { kind: 'survey', planet }, { font: 'bold 12px Verdana, sans-serif' });
    }
    y += 56;
  }
  y += 6;
  if (sys.haven) {
    ctx.strokeStyle = PANEL_EDGE;
    ctx.beginPath(); ctx.moveTo(x + 16, y); ctx.lineTo(x + w - 16, y); ctx.stroke();
    y += 22;
    text(ctx, 'HAVEN MARKET', x + 18, y, 'bold 12px Verdana, sans-serif', GOLD);
    y += 8;
    button(ctx, x + 16, y, 116, 30, `Fuel +${PRICES.fuelLot.n} · ${PRICES.fuelLot.cost}c`, { kind: 'buy-fuel' }, { font: 'bold 11.5px Verdana, sans-serif' });
    button(ctx, x + 140, y, 116, 30, `Food +${PRICES.provLot.n} · ${PRICES.provLot.cost}c`, { kind: 'buy-prov' }, { font: 'bold 11.5px Verdana, sans-serif' });
    button(ctx, x + 264, y, 112, 30, `Hull +${PRICES.repairLot.n} · ${PRICES.repairLot.cost}c`, { kind: 'buy-repair' }, { font: 'bold 11.5px Verdana, sans-serif' });
    y += 44;
    text(ctx, 'SHIPWRIGHT — UPGRADES', x + 18, y, 'bold 12px Verdana, sans-serif', GOLD);
    y += 6;
    UPGRADES.forEach((up, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = x + 16 + col * 184;
      const by = y + row * 52;
      const owned = game.upgrades[up.id];
      button(ctx, bx, by, 176, 44, '', { kind: 'buy-upgrade', id: up.id }, { disabled: owned, fill: 'rgba(30, 60, 110, 0.85)' });
      text(ctx, up.name, bx + 88, by + 17, 'bold 11px Verdana, sans-serif', owned ? '#8a93ad' : INK, 'center');
      text(ctx, owned ? 'FITTED' : `${up.cost}c`, bx + 88, by + 33, 'bold 11px Verdana, sans-serif', owned ? DIM : GOLD, 'center');
    });
    y += 3 * 52 + 2;
    text(ctx, UPGRADES[0].blurb + ' · ' + UPGRADES[2].blurb, x + 18, y, '10.5px Verdana, sans-serif', DIM);
  } else {
    text(ctx, 'Survey every world before you sail on —', x + 18, y + 4, '12px Verdana, sans-serif', DIM);
    text(ctx, 'a shard left behind is a long sail back.', x + 18, y + 20, '12px Verdana, sans-serif', DIM);
  }
}

// ---------------------------------------------------------------- title and end screens

function drawBigShip(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.5);
  drawSail(ctx, 0, 0, 0, 1, time);
  ctx.restore();
}

function drawTitle(ctx, game) {
  drawSky(ctx, game);
  drawNebulae(ctx, game, false);
  for (const sys of game.galaxy.systems) {
    ctx.fillStyle = sys.hue;
    ctx.beginPath();
    ctx.arc(sys.x, sys.y, 3.4, 0, 6.2832);
    ctx.fill();
  }
  drawBigShip(ctx, 330, 400, 5.2, game.time);
  text(ctx, 'STARLIGHT TACK', 600, 268, 'bold 66px Georgia, serif', GOLD);
  text(ctx, 'You sail on the wind of stars — run before it to fly, tack against it and pay in fuel.',
    600, 306, 'italic 17px Georgia, serif', INK);
  text(ctx, '24 star systems · 58 worlds in 8 kinds · 12 lost archive shards',
    600, 338, 'bold 14.5px Verdana, sans-serif', '#cfe0ff');
  text(ctx, '4 havens · 6 ship upgrades · 12 medals · a 60-day voyage',
    600, 362, 'bold 14.5px Verdana, sans-serif', '#cfe0ff');
  text(ctx, 'The Meridian Archive was scattered across the Pale Reach. Survey its worlds, recover all',
    600, 408, '14.5px Verdana, sans-serif', INK);
  text(ctx, '12 shards, and carry them to the Far Beacon before your provisions — or the season — run out.',
    600, 430, '14.5px Verdana, sans-serif', INK);
  text(ctx, 'Click a star to set course. The wind is free; correcting against it burns fuel.',
    600, 474, '13px Verdana, sans-serif', DIM);
  text(ctx, 'Survey worlds from the docked panel (1 day each). Havens sell fuel, food, repairs, upgrades.',
    600, 496, '13px Verdana, sans-serif', DIM);
  text(ctx, 'WASD / arrow keys thrust by hand · Space brakes · Nebulae eat hull.',
    600, 518, '13px Verdana, sans-serif', DIM);
  button(ctx, 600, 556, 250, 56, 'SET SAIL', { kind: 'start' }, { font: 'bold 21px Verdana, sans-serif', fill: 'rgba(178, 124, 30, 0.92)' });
}

function drawEnd(ctx, game) {
  drawSky(ctx, game);
  for (const sys of game.galaxy.systems) drawSystem(ctx, game, sys);
  ctx.fillStyle = 'rgba(3, 5, 14, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const won = game.mode === 'won';
  panel(ctx, 290, 120, 700, 540);
  text(ctx, won ? 'THE ARCHIVE IS WHOLE' : 'ADRIFT', 640, 196, 'bold 42px Georgia, serif', won ? GOLD : '#ff9d7a', 'center');
  text(ctx, won
    ? `On day ${game.day} the SV Tern moored at the Far Beacon and delivered all 12 shards.`
    : game.loseReason, 640, 232, '14px Verdana, sans-serif', INK, 'center');
  const rows = [
    ['Days sailed', `${Math.min(game.day, VOYAGE_DAYS)} of ${VOYAGE_DAYS}`],
    ['Systems charted', `${chartedCount(game)} of 24`],
    ['Worlds surveyed', `${game.surveyedCount} of 58`],
    ['Archive shards', `${game.shards} of ${SHARD_TOTAL}`],
    ['Credits in hand', `${game.credits}c`],
    ['FINAL SCORE', `${game.finalScore}`],
  ];
  rows.forEach((row, i) => {
    const y = 282 + i * 34;
    text(ctx, row[0], 380, y, i === 5 ? 'bold 16px Verdana, sans-serif' : '14.5px Verdana, sans-serif', i === 5 ? GOLD : DIM);
    text(ctx, row[1], 900, y, i === 5 ? 'bold 18px Verdana, sans-serif' : 'bold 15px Verdana, sans-serif', i === 5 ? GOLD : INK, 'right');
  });
  const earned = MEDALS.filter((m) => game.medals[m.id]);
  text(ctx, `MEDALS — ${earned.length} of ${MEDALS.length}`, 640, 512, 'bold 12px Verdana, sans-serif', GOLD, 'center');
  text(ctx, earned.length ? earned.map((m) => m.name).join(' · ') : 'None this voyage.',
    640, 534, '12.5px Verdana, sans-serif', INK, 'center');
  button(ctx, 515, 572, 250, 52, 'NEW VOYAGE', { kind: 'restart' }, { font: 'bold 18px Verdana, sans-serif', fill: 'rgba(178, 124, 30, 0.92)' });
}

// ---------------------------------------------------------------- the frame

export function draw(ctx, game, windField) {
  hot.length = 0;
  drawWind.field = windField;
  if (game.mode === 'title') { drawTitle(ctx, game); return; }
  drawSky(ctx, game);
  drawNebulae(ctx, game);
  drawRouteWeb(ctx, game);
  for (const sys of game.galaxy.systems) drawSystem(ctx, game, sys);
  drawWind(ctx, game);
  drawShip(ctx, game);
  drawHud(ctx, game);
  drawLog(ctx, game);
  if (game.ship.docked !== null && game.mode === 'chart') drawDockedPanel(ctx, game);
  drawBanner(ctx, game);
  if (game.mode === 'won' || game.mode === 'lost') drawEnd(ctx, game);
}
