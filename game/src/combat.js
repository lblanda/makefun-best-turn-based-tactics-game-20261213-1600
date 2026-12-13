// Combat resolution: attacks, the five keeper abilities, hazards, floating feedback.
import { CLASSES } from './config.js';
import { terrainAt, hitBreakdown, damagePreview, unitAt, inBoard, dist } from './board.js';
export function floatText(state, x, y, text, color) { state.floaters.push({ x, y, text, color, t: 0 }); }
export function logLine(state, text) { state.log.unshift(text); state.log = state.log.slice(0, 6); }
export function applyDamage(state, target, amount, why) {
  let left = amount;
  if (target.shield > 0) { const absorbed = Math.min(target.shield, left); target.shield -= absorbed; left -= absorbed;
    if (absorbed) floatText(state, target.x, target.y, 'Ward −' + absorbed, '#7ab8ff'); }
  target.hp -= left; target.flash = 1;
  if (left > 0) floatText(state, target.x, target.y, '−' + left + (why ? ' ' + why : ''), '#ff8a7a');
  if (target.hp <= 0 && target.alive) { target.alive = false; target.hp = 0;
    floatText(state, target.x, target.y, 'DOWN', '#ffffff');
    logLine(state, CLASSES[target.cls].name + ' is down.'); }
}
export function resolveAttack(state, attacker, target, rng) {
  const { rows, total } = hitBreakdown(state.map, attacker, target);
  const roll = Math.floor(rng() * 100) + 1;
  const name = CLASSES[attacker.cls].name, tname = CLASSES[target.cls].name;
  if (roll > total) {
    const worst = rows.filter(r => r[1] < 0).sort((a, b) => a[1] - b[1])[0];
    const reason = worst ? worst[0].toLowerCase() : 'a gust off the water';
    floatText(state, target.x, target.y, 'MISS — ' + reason, '#cfd8ff');
    logLine(state, name + ' missed ' + tname + ' (' + roll + ' vs ' + total + '%): ' + reason + '.');
    state.lastMiss = { attacker: name, target: tname, roll, total, reason };
    return false;
  }
  const p = damagePreview(state.map, attacker, target);
  const crit = roll <= 10, dmg = p.low + Math.floor(rng() * (p.high - p.low + 1)) + (crit ? 4 : 0);
  floatText(state, target.x, target.y, crit ? 'CRITICAL!' : 'HIT ' + total + '%', crit ? '#ffd97a' : '#ffffff');
  logLine(state, name + ' hit ' + tname + ' for ' + dmg + (crit ? ' (critical)' : '') + '.');
  applyDamage(state, target, dmg, '');
  return true;
}
function slide(state, unit, dx, dy, steps) {
  let moved = 0;
  for (let i = 0; i < steps; i++) {
    const nx = unit.x + dx, ny = unit.y + dy;
    if (!inBoard(nx, ny) || terrainAt(state.map, nx, ny).block || unitAt(state.units, nx, ny)) {
      applyDamage(state, unit, 3, 'slam'); logLine(state, CLASSES[unit.cls].name + ' slammed into an obstacle (+3).'); break;
    }
    unit.x = nx; unit.y = ny; moved++;
  }
  if (moved) landingHazards(state, unit);
  return moved;
}
export function landingHazards(state, unit) {
  const t = terrainAt(state.map, unit.x, unit.y);
  if (t.hazard) { applyDamage(state, unit, t.hazard, 'bramble'); logLine(state, CLASSES[unit.cls].name + ' landed in brine bramble (−' + t.hazard + ').'); }
  if (t.wet) floatText(state, unit.x, unit.y, 'WET', '#5fd4c4');
}
// Returns true when the ability was spent. Abilities are the combos: mark→execute, shove→hazard,
// reel→out of cover, ward→survive, spark→wet chain.
export function useAbility(state, unit, target, rng) {
  const c = CLASSES[unit.cls];
  if (unit.cls === 'lanternist') { target.marked = 2; floatText(state, target.x, target.y, 'MARKED +25 hit', '#ffd97a');
    logLine(state, 'Lanternist marked ' + CLASSES[target.cls].name + ': allies hit easier and harder.'); return true; }
  if (unit.cls === 'tidecaller') { const healed = Math.min(10, target.maxHp - target.hp); target.hp += healed; target.shield += 6;
    floatText(state, target.x, target.y, '+' + healed + ' HP, ward 6', '#8affc1');
    logLine(state, 'Tidecaller mended ' + CLASSES[target.cls].name + ' (+' + healed + ', ward 6).'); return true; }
  if (unit.cls === 'warden') { const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
    const axis = Math.abs(target.x - unit.x) >= Math.abs(target.y - unit.y) ? [dx, 0] : [0, dy];
    logLine(state, 'Warden shoved ' + CLASSES[target.cls].name + ' across the causeway.');
    slide(state, target, axis[0], axis[1], 2); return true; }
  if (unit.cls === 'harpooner') { const dx = Math.sign(unit.x - target.x), dy = Math.sign(unit.y - target.y);
    const axis = Math.abs(unit.x - target.x) >= Math.abs(unit.y - target.y) ? [dx, 0] : [0, dy];
    logLine(state, 'Harpooner reeled ' + CLASSES[target.cls].name + ' out of position.');
    slide(state, target, axis[0], axis[1], 2); return true; }
  if (unit.cls === 'sparkwright') {
    floatText(state, target.x, target.y, 'CHAIN SPARK', '#ff9d5c');
    const near = state.units.filter(u => u.alive && u.side !== unit.side && dist(u, target) <= 1);
    for (const u of near) { const wet = terrainAt(state.map, u.x, u.y).wet ? 5 : 0;
      applyDamage(state, u, 6 + wet, wet ? 'wet!' : 'spark'); }
    logLine(state, 'Sparkwright chained lightning through ' + near.length + ' foe(s).'); return true; }
  return false;
}
export function abilityRange(unit) {
  return { warden: [1,1], lanternist: [1,4], harpooner: [2,4], tidecaller: [0,3], sparkwright: [1,3] }[unit.cls] || [1,1];
}
export function abilityTargets(state, unit) {
  const [lo, hi] = abilityRange(unit);
  return state.units.filter(u => u.alive && dist(unit, u) >= lo && dist(unit, u) <= hi &&
    (unit.cls === 'tidecaller' ? u.side === unit.side : u.side !== unit.side));
}
