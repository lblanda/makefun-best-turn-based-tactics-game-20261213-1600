// Canvas rendering: readable grid, terrain, range overlays that never hide the board,
// and a distinct silhouette per class (shield, lantern, harpoon, wave-hood, coil / wraiths).
import { COLS, ROWS, TILE, CLASSES } from './config.js';
import { terrainAt, key } from './board.js';
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function drawTerrain(ctx, state, x, y, t) {
  const px = x * TILE, py = y * TILE, ter = terrainAt(state.map, x, y), ch = state.map.rows[y][x];
  ctx.fillStyle = (x + y) % 2 ? ter.color : ter.top; ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(10,16,28,.35)'; ctx.lineWidth = 1; ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
  ctx.save(); ctx.translate(px, py);
  if (ch === '~') { ctx.strokeStyle = 'rgba(190,240,255,.75)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); const yy = 16 + i * 20 + Math.sin(t / 500 + x + i) * 2;
      ctx.moveTo(8, yy); ctx.quadraticCurveTo(24, yy - 7, 40, yy); ctx.quadraticCurveTo(54, yy + 6, 64, yy); ctx.stroke(); } }
  if (ch === 'r') { ctx.fillStyle = '#b8b096'; for (const [cx, cy, r] of [[20,48,13],[42,38,16],[54,54,10]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.fill(); } ctx.fillStyle = '#6e6a58';
      ctx.font = 'bold 11px system-ui'; ctx.fillText('COVER', 12, 16); }
  if (ch === '^') { ctx.fillStyle = '#9690b4'; ctx.beginPath(); ctx.moveTo(6,62); ctx.lineTo(36,12); ctx.lineTo(66,62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e4ff'; ctx.beginPath(); ctx.moveTo(27,28); ctx.lineTo(36,12); ctx.lineTo(45,28); ctx.lineTo(36,34); ctx.closePath(); ctx.fill();
    ctx.font = 'bold 11px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('HIGH +1 RNG', 4, 70); }
  if (ch === '#') { ctx.fillStyle = '#655e78'; ctx.fillRect(4, 8, 64, 56); ctx.fillStyle = '#7d7594';
    ctx.fillRect(4, 8, 64, 12); ctx.fillRect(4, 32, 30, 10); ctx.fillRect(38, 48, 30, 10);
    ctx.strokeStyle = '#332e44'; ctx.strokeRect(4, 8, 64, 56); }
  if (ch === '*') { ctx.strokeStyle = '#2e5238'; ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(8 + i * 11, 64);
      ctx.quadraticCurveTo(14 + i * 10, 30, 6 + i * 12, 12 + (i % 3) * 8); ctx.stroke(); }
    ctx.fillStyle = '#ff7a9d'; for (const [cx, cy] of [[16,26],[38,16],[56,34],[28,46]]) { ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill(); }
    ctx.font = 'bold 11px system-ui'; ctx.fillStyle = '#dff5e2'; ctx.fillText('BRAMBLE −4', 5, 70); }
  if (ch === 'B') { ctx.fillStyle = '#5c4218'; ctx.fillRect(30, 26, 12, 38);
    const glow = ctx.createRadialGradient(36, 20, 2, 36, 20, 34);
    glow.addColorStop(0, 'rgba(255,230,150,.95)'); glow.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(36, 20, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9a3'; ctx.beginPath(); ctx.arc(36, 20, 10, 0, 7); ctx.fill();
    ctx.font = 'bold 11px system-ui'; ctx.fillStyle = '#fff3cf'; ctx.fillText('BEACON', 12, 70); }
  ctx.restore();
}
function drawUnitShape(ctx, u, t) {
  const c = CLASSES[u.cls], bob = Math.sin(t / 420 + u.id * 1.7) * 1.6;
  ctx.save(); ctx.translate(u.x * TILE + 36 + (u.dx || 0), u.y * TILE + 40 + bob + (u.dy || 0));
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 24, 20, 6, 0, 0, 7); ctx.fill();
  const body = u.flash > 0 ? '#ffffff' : c.color, dark = c.dark;
  ctx.fillStyle = body; ctx.strokeStyle = dark; ctx.lineWidth = 3;
  if (u.cls === 'warden') { // broad shield-bearer
    ctx.beginPath(); ctx.moveTo(-17,-16); ctx.lineTo(17,-16); ctx.lineTo(13,22); ctx.lineTo(-13,22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark; ctx.fillRect(-4,-16,8,38); ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(0,-24,9,0,7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#5c4218'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(17,-8); ctx.lineTo(28,-24); ctx.stroke();
    ctx.fillStyle = '#8a8a9a'; ctx.beginPath(); ctx.arc(29,-26,8,0,7); ctx.fill();
  } else if (u.cls === 'lanternist') { // tall hat + raised lantern
    ctx.beginPath(); ctx.moveTo(-12,22); ctx.lineTo(0,-18); ctx.lineTo(12,22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark; ctx.fillRect(-9,-34,18,16); ctx.fillRect(-14,-19,28,5);
    ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(8,-6); ctx.lineTo(24,-20); ctx.stroke();
    const g = ctx.createRadialGradient(27,-14,1,27,-14,20); g.addColorStop(0,'rgba(255,240,180,1)'); g.addColorStop(1,'rgba(255,200,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(27,-14,20,0,7); ctx.fill();
    ctx.fillStyle = '#ffe9a3'; ctx.fillRect(21,-20,12,13); ctx.strokeRect(21,-20,12,13);
  } else if (u.cls === 'harpooner') { // lean, long harpoon diagonal
    ctx.beginPath(); ctx.moveTo(-10,22); ctx.lineTo(-4,-16); ctx.lineTo(10,-12); ctx.lineTo(12,22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8f6f2'; ctx.beginPath(); ctx.arc(2,-22,8,0,7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d8d8e8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-20,16); ctx.lineTo(26,-28); ctx.stroke();
    ctx.fillStyle = '#d8d8e8'; ctx.beginPath(); ctx.moveTo(26,-28); ctx.lineTo(17,-27); ctx.lineTo(24,-18); ctx.closePath(); ctx.fill();
  } else if (u.cls === 'tidecaller') { // wave hood
    ctx.beginPath(); ctx.moveTo(-15,22); ctx.quadraticCurveTo(-18,-14,0,-26); ctx.quadraticCurveTo(18,-14,15,22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#eaf4ff'; ctx.beginPath(); ctx.arc(0,-12,9,0,7); ctx.fill();
    ctx.strokeStyle = '#bfe0ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-14,10);
    ctx.quadraticCurveTo(-6,2,2,10); ctx.quadraticCurveTo(9,17,15,9); ctx.stroke();
  } else if (u.cls === 'sparkwright') { // coil backpack, antennae
    ctx.beginPath(); ctx.moveTo(-12,22); ctx.lineTo(-10,-12); ctx.lineTo(12,-12); ctx.lineTo(13,22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff0e0'; ctx.beginPath(); ctx.arc(0,-20,8,0,7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = dark; ctx.lineWidth = 3;
    for (const s of [-1,1]) { ctx.beginPath(); ctx.moveTo(s*6,-26); ctx.lineTo(s*16,-38); ctx.stroke();
      ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(s*17,-39,4,0,7); ctx.fill(); }
    ctx.strokeStyle = '#ffe9a3'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(14,-8); ctx.lineTo(22,0); ctx.lineTo(15,2); ctx.lineTo(24,12); ctx.stroke();
  } else if (u.cls === 'maw') { // huge jaw
    ctx.beginPath(); ctx.ellipse(0,2,24,19,0,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5c1616'; ctx.beginPath(); ctx.ellipse(0,6,17,10,0,0,7); ctx.fill();
    ctx.fillStyle = '#fff'; for (let i=0;i<6;i++){ ctx.beginPath(); const tx=-14+i*5.6;
      ctx.moveTo(tx,-2); ctx.lineTo(tx+3,6); ctx.lineTo(tx+5,-2); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#ffe97a'; ctx.beginPath(); ctx.arc(-10,-14,4,0,7); ctx.arc(10,-14,4,0,7); ctx.fill();
  } else if (u.cls === 'herald') { // horned tempest figure
    ctx.beginPath(); ctx.moveTo(-14,22); ctx.lineTo(-6,-20); ctx.lineTo(8,-20); ctx.lineTo(15,22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = dark; ctx.lineWidth = 5;
    for (const s of [-1,1]) { ctx.beginPath(); ctx.moveTo(s*6,-24); ctx.quadraticCurveTo(s*22,-34,s*24,-18); ctx.stroke(); }
    ctx.fillStyle = '#2e2e5c'; ctx.beginPath(); ctx.arc(1,-24,8,0,7); ctx.fill();
    ctx.strokeStyle = '#cfd8ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(16,18); ctx.lineTo(22,-30); ctx.stroke();
  } else if (u.cls === 'skitter') { // low many-legged
    ctx.strokeStyle = dark; ctx.lineWidth = 3;
    for (const s of [-1,1]) for (let i=0;i<3;i++){ ctx.beginPath(); ctx.moveTo(s*8,-2+i*7); ctx.lineTo(s*24,4+i*8); ctx.stroke(); }
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0,4,15,11,0,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2e3a14'; ctx.beginPath(); ctx.arc(-5,-2,3,0,7); ctx.arc(5,-2,3,0,7); ctx.fill();
  } else if (u.cls === 'archer') { // bow arc
    ctx.beginPath(); ctx.moveTo(-10,22); ctx.lineTo(0,-16); ctx.lineTo(11,22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f0e6ff'; ctx.beginPath(); ctx.arc(0,-22,8,0,7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e8d8ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(14,-4,20,-1.2,1.2); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(21,-22); ctx.lineTo(21,14); ctx.stroke();
  } else { // husk: hunched
    ctx.beginPath(); ctx.moveTo(-14,22); ctx.quadraticCurveTo(-18,-8,-2,-16); ctx.quadraticCurveTo(16,-10,13,22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8ecd8'; ctx.beginPath(); ctx.arc(4,-14,8,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2e3626'; ctx.beginPath(); ctx.arc(1,-15,2.5,0,7); ctx.arc(8,-15,2.5,0,7); ctx.fill();
  }
  ctx.restore();
  // HP bar + status pips, always legible
  const px = u.x * TILE, py = u.y * TILE;
  ctx.fillStyle = 'rgba(8,12,20,.78)'; roundRect(ctx, px + 6, py + 58, 60, 11, 4); ctx.fill();
  ctx.fillStyle = u.side === 'hero' ? '#5ce08a' : '#ff7a6e';
  roundRect(ctx, px + 8, py + 60, 56 * Math.max(0, u.hp / u.maxHp), 7, 3); ctx.fill();
  ctx.font = 'bold 10px system-ui'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText(u.hp + '/' + u.maxHp, px + 36, py + 67); ctx.textAlign = 'left';
  if (u.shield > 0) { ctx.fillStyle = '#7ab8ff'; ctx.font = 'bold 11px system-ui'; ctx.fillText('⛨' + u.shield, px + 4, py + 14); }
  if (u.marked > 0) { ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 12px system-ui'; ctx.fillText('◆ MARKED', px + 14, py + 14); }
  if (u.side === 'hero' && u.acted) { ctx.fillStyle = 'rgba(8,12,20,.45)'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#cfd8ff'; ctx.font = 'bold 11px system-ui'; ctx.fillText('DONE', px + 20, py + 16); }
}
export function drawBoard(ctx, state, t) {
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(ctx, state, x, y, t);
  // Move range: translucent fill + border, terrain stays visible underneath.
  if (state.moveTiles) for (const k of state.moveTiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    ctx.fillStyle = 'rgba(92,224,138,.30)'; ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(160,255,190,.9)'; ctx.lineWidth = 2; ctx.strokeRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6);
  }
  // Attack / ability targets: corner brackets, never a filled wash over the unit.
  for (const u of state.targets || []) {
    const px = u.x * TILE, py = u.y * TILE; ctx.strokeStyle = state.mode === 'ability' ? '#ffd97a' : '#ff5c4c'; ctx.lineWidth = 4;
    for (const [cx, cy, dx, dy] of [[6,6,1,1],[66,6,-1,1],[6,66,1,-1],[66,66,-1,-1]]) {
      ctx.beginPath(); ctx.moveTo(px + cx + dx * 14, py + cy); ctx.lineTo(px + cx, py + cy); ctx.lineTo(px + cx, py + cy + dy * 14); ctx.stroke(); }
  }
  if (state.hover) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(state.hover.x * TILE + 2, state.hover.y * TILE + 2, TILE - 4, TILE - 4); }
  if (state.selected && state.selected.alive) { const u = state.selected;
    ctx.strokeStyle = '#ffe97a'; ctx.lineWidth = 4; ctx.setLineDash([8, 5]); ctx.lineDashOffset = -t / 40;
    ctx.strokeRect(u.x * TILE + 2, u.y * TILE + 2, TILE - 4, TILE - 4); ctx.setLineDash([]);
    ctx.fillStyle = '#ffe97a'; ctx.beginPath();
    ctx.moveTo(u.x * TILE + 28, u.y * TILE - 2); ctx.lineTo(u.x * TILE + 44, u.y * TILE - 2); ctx.lineTo(u.x * TILE + 36, u.y * TILE + 9); ctx.closePath(); ctx.fill();
  }
  for (const u of state.units.filter(u => u.alive)) drawUnitShape(ctx, u, t);
  for (const f of state.floaters) { ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 4;
    const fx = f.x * TILE + 36, fy = f.y * TILE + 6 - f.t * 34;
    ctx.strokeText(f.text, fx, fy); ctx.fillStyle = f.color; ctx.fillText(f.text, fx, fy); ctx.textAlign = 'left'; }
  if (state.banner) { ctx.fillStyle = 'rgba(8,14,26,.72)'; ctx.fillRect(0, 268, COLS * TILE, 92);
    ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9a3';
    ctx.fillText(state.banner, COLS * TILE / 2, 326); ctx.textAlign = 'left'; }
}
export { key };
