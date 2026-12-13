// Board geometry: terrain lookup, movement flood-fill (Dijkstra), line of sight, hit maths.
import { COLS, ROWS, TERRAIN, CLASSES } from './config.js';
export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export function terrainAt(map, x, y) { return TERRAIN[map.rows[y][x]]; }
export function unitAt(units, x, y) { return units.find(u => u.alive && u.x === x && u.y === y); }

// Tiles a unit can reach this turn, with the cheapest path to each (terrain costs, units block).
export function reachableTiles(map, units, unit) {
  const budget = CLASSES[unit.cls].move, best = new Map(), prev = new Map();
  const queue = [[0, unit.x, unit.y]]; best.set(key(unit.x, unit.y), 0);
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = queue.shift();
    if (cost > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBoard(nx, ny)) continue;
      const t = terrainAt(map, nx, ny);
      if (t.block) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const nc = cost + t.cost;
      if (nc > budget || nc >= (best.get(key(nx, ny)) ?? 99)) continue;
      best.set(key(nx, ny), nc); prev.set(key(nx, ny), key(x, y)); queue.push([nc, nx, ny]);
    }
  }
  for (const k of [...best.keys()]) { const [x, y] = k.split(',').map(Number); if (unitAt(units, x, y) && !(x === unit.x && y === unit.y)) best.delete(k); }
  return { tiles: best, prev };
}
export function pathTo(prev, x, y) {
  const path = []; let k = key(x, y);
  while (k) { const [px, py] = k.split(',').map(Number); path.unshift({ x: px, y: py }); k = prev.get(k); }
  return path;
}
// Walls block sight; everything else is open causeway air.
export function hasLineOfSight(map, a, b) {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 4;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(a.x + (b.x - a.x) * i / steps), y = Math.round(a.y + (b.y - a.y) * i / steps);
    if ((x !== a.x || y !== a.y) && (x !== b.x || y !== b.y) && terrainAt(map, x, y).block) return false;
  }
  return true;
}
export function effectiveRange(map, unit) {
  const [lo, hi] = CLASSES[unit.cls].range;
  return [lo, hi + (terrainAt(map, unit.x, unit.y).high ? 1 : 0)];
}
export function canAttack(map, attacker, target) {
  const [lo, hi] = effectiveRange(map, attacker), d = dist(attacker, target);
  return d >= lo && d <= hi && hasLineOfSight(map, attacker, target);
}
// Every modifier is named, so the preview (and a miss) can explain itself.
export function hitBreakdown(map, attacker, target) {
  const rows = [['Base accuracy', CLASSES[attacker.cls].hit]];
  const tt = terrainAt(map, target.x, target.y), at = terrainAt(map, attacker.x, attacker.y);
  if (tt.cover) rows.push([tt.name + ' cover', -tt.cover]);
  if (at.high && !tt.high) rows.push(['High ground', 15]);
  if (tt.high && !at.high) rows.push(['Target above you', -10]);
  if (target.marked > 0) rows.push(['Lantern mark', 25]);
  if (tt.wet) rows.push(['Target wading, exposed', 10]);
  const total = Math.max(5, Math.min(100, rows.reduce((s, r) => s + r[1], 0)));
  return { rows, total };
}
export function damagePreview(map, attacker, target) {
  const base = CLASSES[attacker.cls].dmg, bonus = target.marked > 0 ? 4 : 0;
  const wetBonus = attacker.cls === 'sparkwright' && terrainAt(map, target.x, target.y).wet ? 5 : 0;
  return { low: base + bonus + wetBonus - 2, high: base + bonus + wetBonus + 2, markBonus: bonus, wetBonus };
}
