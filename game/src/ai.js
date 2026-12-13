// Enemy AI: each wraith picks the move+target that hurts most while avoiding hazards,
// preferring marked/weak keepers, cover and high ground for itself.
import { CLASSES } from './config.js';
import { reachableTiles, canAttack, hitBreakdown, terrainAt, dist } from './board.js';
import { resolveAttack, landingHazards, logLine } from './combat.js';
export function planEnemyTurn(state, unit) {
  const heroes = state.units.filter(u => u.alive && u.side === 'hero');
  if (!heroes.length) return null;
  const { tiles } = reachableTiles(state.map, state.units, unit);
  let best = null;
  for (const k of tiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    const ghost = { ...unit, x, y }, t = terrainAt(state.map, x, y);
    let score = -Math.min(...heroes.map(h => dist(ghost, h))) * 2;
    if (t.cover) score += t.cover / 5;
    if (t.high) score += 4;
    if (t.hazard) score -= 14;
    if (t.wet) score -= 3;
    let target = null;
    for (const h of heroes) if (canAttack(state.map, ghost, h)) {
      const expected = hitBreakdown(state.map, ghost, h).total / 100 * CLASSES[unit.cls].dmg;
      const killBonus = h.hp <= CLASSES[unit.cls].dmg + 2 ? 12 : 0;
      const weakBonus = (1 - h.hp / h.maxHp) * 6;
      if (!target || expected + killBonus + weakBonus > target.value)
        target = { unit: h, value: expected + killBonus + weakBonus };
    }
    if (target) score += 30 + target.value;
    if (!best || score > best.score) best = { x, y, target: target && target.unit, score };
  }
  return best;
}
export function takeEnemyTurn(state, unit, rng) {
  const plan = planEnemyTurn(state, unit);
  if (!plan) return;
  unit.x = plan.x; unit.y = plan.y; landingHazards(state, unit);
  if (!unit.alive) return;
  if (plan.target && plan.target.alive && canAttack(state.map, unit, plan.target))
    resolveAttack(state, unit, plan.target, rng);
  else logLine(state, CLASSES[unit.cls].name + ' advances through the flood.');
  unit.acted = true;
}
