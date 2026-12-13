// Salt & Signal — game orchestration: phases, selection, movement, previews, enemy phase,
// campaign flow (3 maps), keyboard+mouse input, and the screenshot demo states (?shot=).
import { MAPS, CLASSES, TILE, makeUnit } from './config.js';
import { reachableTiles, pathTo, canAttack, hitBreakdown, damagePreview, terrainAt, unitAt, effectiveRange } from './board.js';
import { resolveAttack, useAbility, abilityTargets, landingHazards, logLine, floatText } from './combat.js';
import { takeEnemyTurn } from './ai.js';
import { drawBoard } from './render.js';
import { blip, toggleMute } from './audio.js';
import { applyShot } from './shots.js';

let seed = Number(new URLSearchParams(location.search).get('seed') || 7);
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const $ = id => document.getElementById(id);
const ctx = $('board').getContext('2d');

export const state = { mapIndex: 0, map: null, units: [], round: 1, phase: 'hero', selected: null,
  mode: 'attack', moveTiles: null, movePrev: null, targets: [], hover: null, previewTarget: null,
  floaters: [], log: [], banner: '', beaconRounds: 0, over: false, busy: false, cursor: { x: 1, y: 4 } };

export function loadMap(index) {
  state.mapIndex = index; state.map = MAPS[index]; state.round = 1; state.phase = 'hero';
  state.beaconRounds = 0; state.over = false; state.floaters = []; state.log = []; state.previewTarget = null;
  let id = 0;
  state.units = [
    ...state.map.heroes.map(([cls, x, y]) => makeUnit(cls, 'hero', x, y, id++)),
    ...state.map.foes.map(([cls, x, y]) => makeUnit(cls, 'foe', x, y, id++)),
  ];
  logLine(state, state.map.brief);
  select(state.units[0]);
  banner('ROUND 1 — YOUR MOVE');
  refresh();
}
function banner(text) { state.banner = text; setTimeout(() => { if (state.banner === text) state.banner = ''; }, 1400); }
export function select(unit) {
  state.selected = unit; state.previewTarget = null; state.mode = 'attack';
  if (unit) { state.cursor = { x: unit.x, y: unit.y }; }
  recompute();
}
function recompute() {
  const u = state.selected;
  state.moveTiles = null; state.targets = [];
  if (!u || !u.alive || u.side !== 'hero' || u.acted || state.phase !== 'hero' || state.over) return;
  if (!u.moved) { const r = reachableTiles(state.map, state.units, u); state.moveTiles = r.tiles; state.movePrev = r.prev; }
  state.targets = state.mode === 'ability' ? abilityTargets(state, u)
    : state.units.filter(t => t.alive && t.side === 'foe' && canAttack(state.map, u, t));
}
function finishUnit(u) { u.acted = true; state.previewTarget = null; checkEnd(); refresh(); }
function checkEnd() {
  if (state.over) return false;
  const foes = state.units.filter(u => u.alive && u.side === 'foe');
  const heroes = state.units.filter(u => u.alive && u.side === 'hero');
  const heraldDown = state.mapIndex === 2 && !state.units.some(u => u.cls === 'herald' && u.alive);
  if (!heroes.length) return endMap(false, 'The last lantern went out. The causeway belongs to the storm — this time.');
  if (!foes.length || heraldDown || state.beaconRounds >= 3)
    return endMap(true, state.beaconRounds >= 3 && foes.length
      ? 'The beacon burned for three rounds and the fleet found the channel. The wraiths scatter.'
      : 'The flood recedes. Every keeper who can stand, stands. The signal holds.');
  return false;
}
function endMap(won, text) {
  state.over = true; state.moveTiles = null; state.targets = []; blip(won ? 'win' : 'hit');
  const last = state.mapIndex === MAPS.length - 1;
  $('overlay').hidden = false;
  $('overlay').innerHTML = '<div class="card"><h1>' + (won ? (last ? '☀ THE SIGNAL HOLDS' : '⚓ MAP WON') : '🌊 THE TIDE TAKES IT') + '</h1>' +
    '<p>' + text + '</p><p>Rounds: ' + state.round + ' · Keepers standing: ' +
    state.units.filter(u => u.alive && u.side === 'hero').length + '/5 · Wraiths down: ' +
    state.units.filter(u => !u.alive && u.side === 'foe').length + '</p>' +
    '<div class="maps">' + MAPS.map((m, i) => '<div class="mapbox"><b>' + m.name + '</b><span>' + m.objective + '</span><span>' +
      (i < state.mapIndex || (won && i === state.mapIndex) ? '✓ cleared' : i === state.mapIndex ? '● you are here' : '○ ahead') + '</span></div>').join('') + '</div>' +
    '<button class="primary" id="nextBtn">' + (won && !last ? 'Sail to ' + MAPS[state.mapIndex + 1].name.split('·')[1] + ' →' : 'Play the campaign again') + '</button></div>';
  $('nextBtn').onclick = () => { $('overlay').hidden = true; loadMap(won && !last ? state.mapIndex + 1 : 0); };
  return true;
}
async function endTurn() {
  if (state.phase !== 'hero' || state.over || state.busy) return;
  state.busy = true; state.phase = 'foe'; state.moveTiles = null; state.targets = []; state.previewTarget = null;
  banner('ENEMY PHASE'); blip('turn'); refresh();
  await wait(650);
  for (const foe of state.units.filter(u => u.alive && u.side === 'foe')) {
    if (state.over) break;
    state.selected = foe; refresh(); await wait(420);
    takeEnemyTurn(state, foe, rng); blip('hit'); refresh(); await wait(520);
    if (checkEnd()) break;
  }
  if (!state.over) {
    if (state.units.some(u => u.alive && u.side === 'hero' && terrainAt(state.map, u.x, u.y).beacon)) {
      state.beaconRounds++; floatText(state, 5, 4, 'BEACON ' + state.beaconRounds + '/3', '#ffe97a');
      logLine(state, 'The beacon charges: ' + state.beaconRounds + ' of 3 rounds held.');
    }
    state.round++;
    for (const u of state.units) { u.acted = false; u.moved = false; if (u.marked > 0) u.marked--; }
    state.phase = 'hero'; banner('ROUND ' + state.round + ' — YOUR MOVE'); blip('turn');
    select(state.units.find(u => u.alive && u.side === 'hero'));
    checkEnd();
  }
  state.busy = false; refresh();
}
const wait = ms => new Promise(r => setTimeout(r, ms));

function clickTile(x, y) {
  if (state.phase !== 'hero' || state.over || state.busy) return;
  const u = state.selected, clicked = unitAt(state.units, x, y);
  // Confirming a previewed attack/ability.
  if (u && state.previewTarget && clicked === state.previewTarget) {
    if (state.mode === 'ability') { useAbility(state, u, clicked, rng); blip('ability'); }
    else { resolveAttack(state, u, clicked, rng); blip('hit'); }
    finishUnit(u); autoAdvance(); return;
  }
  // Targeting a bracketed unit shows the preview first — never commit blind.
  if (u && clicked && state.targets.includes(clicked)) { state.previewTarget = clicked; blip('select'); refresh(); return; }
  // Moving along the green tiles (path previewed by hover in the panel).
  if (u && !u.moved && state.moveTiles && state.moveTiles.has(x + ',' + y) && !(x === u.x && y === u.y)) {
    const path = pathTo(state.movePrev, x, y);
    u.x = x; u.y = y; u.moved = true; landingHazards(state, u); blip('move');
    logLine(state, CLASSES[u.cls].name + ' moved ' + (path.length - 1) + ' tile(s) to ' + terrainAt(state.map, x, y).name + '.');
    state.previewTarget = null; recompute(); checkEnd(); refresh(); return;
  }
  if (clicked && clicked.side === 'hero' && !clicked.acted) { select(clicked); blip('select'); refresh(); return; }
  if (clicked) { state.selected = clicked; state.moveTiles = null; state.targets = []; state.previewTarget = null; refresh(); }
}
function autoAdvance() {
  const next = state.units.find(u => u.alive && u.side === 'hero' && !u.acted);
  if (next) select(next); else { state.selected = null; state.moveTiles = null; state.targets = []; }
  refresh();
}
function refresh() {
  const m = state.map;
  $('mapinfo').textContent = m.name + '  ·  Round ' + state.round;
  $('phase').textContent = state.over ? '—' : state.phase === 'hero' ? '● YOUR PHASE' : '● ENEMY PHASE';
  $('phase').style.color = state.phase === 'hero' ? '#8affc1' : '#ff9d8a';
  $('turnorder').innerHTML = '<span class="lbl">TURN ORDER</span>' + state.units.map(u =>
    '<span class="chip ' + u.side + (u.alive ? '' : ' dead') + (u.acted ? ' done' : '') + (u === state.selected ? ' now' : '') + '">' +
    CLASSES[u.cls].name.replace('Drowned ', '').replace('Causeway ', '').replace('Brine ', '').replace('Storm ', '') + ' ' + Math.max(0, u.hp) + '♥</span>').join('');
  $('objective').innerHTML = '<b>Objective:</b> ' + m.objective +
    (state.mapIndex === 1 ? ' <b>Beacon ' + state.beaconRounds + '/3</b>' : '') + '<br>' + m.brief;
  const u = state.selected;
  if (u) { const c = CLASSES[u.cls], t = terrainAt(m, u.x, u.y), [lo, hi] = effectiveRange(m, u);
    $('unitcard').innerHTML = '<h2 style="color:' + c.color + '">' + c.name + (u.side === 'foe' ? ' ☠' : '') + '</h2>' +
      '<div class="stats">HP <b>' + u.hp + '/' + u.maxHp + '</b>' + (u.shield ? ' · Ward ⛨' + u.shield : '') +
      (u.marked ? ' · ◆ MARKED' : '') + '<br>Move ' + c.move + ' · Range ' + lo + '–' + hi + ' · ' + c.weapon +
      ' dmg ' + (c.dmg - 2) + '–' + (c.dmg + 2) + '<br>Standing on: <b>' + t.name + '</b>' +
      (t.cover ? ' (cover −' + t.cover + ' to be hit)' : '') + (t.wet ? ' (Wet: sparks +5)' : '') + (t.high ? ' (+1 range, +15 hit)' : '') + '</div>' +
      (c.ability ? '<div class="ability">✦ ' + c.ability + ': ' + c.abilityText + '</div>' : '');
  } else $('unitcard').innerHTML = '<h2>All keepers acted</h2><div class="stats">End the turn — the wraiths move next.</div>';
  renderPreview(); renderActions();
  $('log').innerHTML = state.log.map(l => '<div>' + l + '</div>').join('');
}
function renderPreview() {
  const u = state.selected, t = state.previewTarget, box = $('preview');
  if (!u || !t) {
    box.innerHTML = '<h3>Damage preview</h3><div class="hint">' + (state.targets.length
      ? 'Bracketed units are in ' + (state.mode === 'ability' ? 'ability' : 'attack') + ' range. Click one to see exact hit % and damage before committing.'
      : 'Select a keeper: green tiles = movement, red brackets = attack range. Terrain, cover, height and marks all change the odds — the preview shows every modifier.') + '</div>' +
      (state.lastMiss ? '<div class="hint">Last miss: ' + state.lastMiss.attacker + ' rolled ' + state.lastMiss.roll +
        ' vs ' + state.lastMiss.total + '% — ' + state.lastMiss.reason + '.</div>' : '');
    return;
  }
  if (state.mode === 'ability') {
    box.innerHTML = '<h3>✦ ' + CLASSES[u.cls].ability + ' → ' + CLASSES[t.cls].name + '</h3><div class="hint">' +
      CLASSES[u.cls].abilityText + '</div><div class="big">Click ' + CLASSES[t.cls].name + ' again to use it</div>';
    return;
  }
  const { rows, total } = hitBreakdown(state.map, u, t), p = damagePreview(state.map, u, t);
  box.innerHTML = '<h3>' + CLASSES[u.cls].name + ' → ' + CLASSES[t.cls].name + ' (' + t.hp + ' HP)</h3><table>' +
    rows.map(r => '<tr><td>' + r[0] + '</td><td>' + (r[1] > 0 && r[0] !== 'Base accuracy' ? '+' : '') + r[1] + '%</td></tr>').join('') +
    '</table><div class="big">' + total + '% to hit · ' + p.low + '–' + p.high + ' damage' +
    (p.markBonus ? ' (mark +4)' : '') + (p.wetBonus ? ' (wet +5)' : '') + ' · crit 10% +4</div>' +
    '<div class="hint">Click the target again to strike, or pick another tile to rethink.</div>';
}
function renderActions() {
  const u = state.selected, mine = u && u.side === 'hero' && !u.acted && state.phase === 'hero' && !state.over;
  $('actions').innerHTML =
    '<button id="atkBtn" class="' + (state.mode === 'attack' ? 'on' : '') + '"' + (mine ? '' : ' disabled') + '>⚔ Attack [1]</button>' +
    (u && CLASSES[u.cls].ability ? '<button id="ablBtn" class="' + (state.mode === 'ability' ? 'on' : '') + '"' + (mine ? '' : ' disabled') + '>✦ ' + CLASSES[u.cls].ability + ' [2]</button>' : '') +
    '<button id="waitBtn"' + (mine ? '' : ' disabled') + '>Wait</button>' +
    '<button id="endBtn" class="primary"' + (state.phase === 'hero' && !state.over ? '' : ' disabled') + '>End Turn [E] →</button>' +
    '<button id="restartBtn">↺ Map</button>';
  if ($('atkBtn')) $('atkBtn').onclick = () => { state.mode = 'attack'; state.previewTarget = null; recompute(); refresh(); };
  if ($('ablBtn')) $('ablBtn').onclick = () => { state.mode = 'ability'; state.previewTarget = null; recompute(); refresh(); };
  $('waitBtn').onclick = () => { if (mine) { logLine(state, CLASSES[u.cls].name + ' waits, lantern raised.'); finishUnit(u); autoAdvance(); } };
  $('endBtn').onclick = endTurn;
  $('restartBtn').onclick = () => { $('overlay').hidden = true; loadMap(state.mapIndex); };
}
// Input: mouse + full keyboard play.
const tileAt = e => { const r = e.target.getBoundingClientRect();
  return { x: Math.floor((e.clientX - r.left) / r.width * 12), y: Math.floor((e.clientY - r.top) / r.height * 9) }; };
$('board').addEventListener('mousemove', e => { state.hover = tileAt(e); });
$('board').addEventListener('click', e => { const t = tileAt(e); clickTile(t.x, t.y); });
addEventListener('keydown', e => {
  if (e.key === 'Tab') { e.preventDefault(); const ready = state.units.filter(u => u.alive && u.side === 'hero' && !u.acted);
    if (ready.length) { const i = ready.indexOf(state.selected); select(ready[(i + 1) % ready.length]); refresh(); } }
  else if (e.key.startsWith('Arrow')) { e.preventDefault();
    state.cursor.x = Math.max(0, Math.min(11, state.cursor.x + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0)));
    state.cursor.y = Math.max(0, Math.min(8, state.cursor.y + (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0)));
    state.hover = { ...state.cursor }; }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clickTile(state.cursor.x, state.cursor.y); }
  else if (e.key === '1' && $('atkBtn')) $('atkBtn').click();
  else if (e.key === '2' && $('ablBtn')) $('ablBtn').click();
  else if (e.key.toLowerCase() === 'e') endTurn();
  else if (e.key.toLowerCase() === 'm') logLine(state, toggleMute() ? 'Sound muted.' : 'Sound on.'), refresh();
  else if (e.key === 'Escape') { state.previewTarget = null; refresh(); }
});
function frame(t) {
  for (const u of state.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - .04);
  state.floaters = state.floaters.filter(f => (f.t += .012) < 1.6);
  drawBoard(ctx, state, t);
  requestAnimationFrame(frame);
}
loadMap(0);
applyShot(state, { loadMap, select, refresh, endMap, banner });
requestAnimationFrame(frame);
