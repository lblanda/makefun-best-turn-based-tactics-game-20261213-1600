// Screenshot demo states (?shot=cover|preview|beacon|victory): each drives the real game
// into a genuine mid-battle state — same units, overlays, preview maths and log as play.
import { logLine } from './combat.js';
export function applyShot(state, api) {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot) return;
  const hero = cls => state.units.find(u => u.cls === cls);
  const foe = (cls, n = 0) => state.units.filter(u => u.cls === cls)[n];
  if (shot === 'cover') {
    // Mid-battle on map 1: Lanternist selected, move range shown, a husk already marked.
    hero('warden').x = 3; hero('warden').y = 4; hero('warden').shield = 6;
    hero('harpooner').x = 3; hero('harpooner').y = 6;
    hero('lanternist').x = 3; hero('lanternist').y = 2;
    foe('husk').x = 5; foe('husk').y = 3; foe('husk').marked = 2; foe('husk').hp = 12;
    foe('skitter').x = 7; foe('skitter').y = 6; foe('skitter').hp = 9;
    state.round = 3; state.banner = '';
    logLine(state, 'Lanternist marked Drowned Husk: allies hit easier and harder.');
    logLine(state, 'Tidecaller mended Warden (+8, ward 6).');
    api.select(hero('lanternist'));
    state.previewTarget = foe('husk');
  } else if (shot === 'preview') {
    // Harpooner on high rock previewing a marked, wading target: every modifier listed.
    hero('harpooner').x = 10; hero('harpooner').y = 4;
    hero('lanternist').x = 6; hero('lanternist').y = 2; hero('lanternist').acted = true;
    hero('warden').x = 6; hero('warden').y = 5; hero('warden').shield = 6;
    foe('husk').x = 5; foe('husk').y = 4; foe('husk').marked = 2; foe('husk').hp = 14;
    foe('skitter').hp = 7; foe('husk', 2).x = 9; foe('husk', 2).y = 6;
    state.round = 4; state.banner = '';
    state.lastMiss = { attacker: 'Sparkwright', target: 'Brine Archer', roll: 71, total: 57, reason: 'reef cover' };
    logLine(state, 'Sparkwright missed Brine Archer (71 vs 57%): reef cover.');
    api.select(hero('harpooner'));
    state.previewTarget = foe('husk');
  } else if (shot === 'beacon') {
    // Map 2: Warden holds the beacon, Sparkwright selected with chain-spark targets bracketed.
    api.loadMap(1);
    hero('warden').x = 5; hero('warden').y = 4; hero('warden').shield = 6; hero('warden').hp = 24;
    hero('sparkwright').x = 4; hero('sparkwright').y = 6;
    foe('husk').x = 6; foe('husk').y = 6; foe('husk').hp = 11;
    foe('skitter', 1).x = 6; foe('skitter', 1).y = 7;
    foe('maw').x = 8; foe('maw').y = 4; foe('maw').hp = 27;
    state.round = 5; state.beaconRounds = 2; state.banner = '';
    logLine(state, 'The beacon charges: 2 of 3 rounds held.');
    logLine(state, 'Causeway Maw slammed into an obstacle (+3).');
    api.select(hero('sparkwright'));
    state.mode = 'ability';
    state.targets = state.units.filter(u => u.alive && u.side === 'foe' &&
      Math.abs(u.x - hero('sparkwright').x) + Math.abs(u.y - hero('sparkwright').y) <= 3);
    state.previewTarget = foe('husk');
  } else if (shot === 'victory') {
    // Campaign-complete screen after map 3, with the three-map journey shown.
    api.loadMap(2);
    for (const u of state.units) if (u.side === 'foe') { u.alive = false; u.hp = 0; }
    hero('warden').hp = 18; hero('lanternist').hp = 20;
    state.round = 7; state.banner = '';
    api.endMap(true, 'The Herald breaks like a wave on the lighthouse rock. Dawn comes up calm, and every signal along the causeway answers yours.');
  }
  api.refresh();
}
