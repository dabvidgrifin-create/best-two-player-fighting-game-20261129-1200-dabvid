// game.js — one clear job: the match state machine (menu → intro → fight →
// roundEnd → matchEnd), projectiles, particles, timer and screenshot poses.
import { VIEW_W, GROUND_Y, ROUND_TIME, MAX_METER, FIGHTERS, moveFor } from './config.js';
import { createFighter, resetFighter, updateFighter, separateBodies, attackHits, applyHit } from './fighters.js';
import { readPlayer, KEYS_P1, KEYS_P2 } from './input.js';
import { sfx } from './audio.js';

export function createGame() {
  const p1 = createFighter(FIGHTERS[0], 330, 1);
  const p2 = createFighter(FIGHTERS[1], 950, -1);
  return {
    p1, p2, phase: 'menu', round: 1, timer: ROUND_TIME, t: 0,
    projectiles: [], particles: [], hitstop: 0, shake: 0,
    banner: '', bannerSub: '', bannerColor: '#ffd23f', winner: null,
    phaseT: 0, boltSpawned: new WeakSet(),
    paused: false, suddenDeath: false, drawRound: false,
  };
}

export function startMatch(g) {
  g.p1.roundsWon = 0; g.p2.roundsWon = 0; g.round = 1;
  startRound(g);
}

export function startRound(g) {
  resetFighter(g.p1, 420, 1);
  resetFighter(g.p2, 860, -1);
  g.projectiles = []; g.particles = [];
  g.timer = ROUND_TIME; g.phase = 'intro'; g.phaseT = 0;
  g.banner = ''; g.bannerSub = ''; g.winner = null; g.hitstop = 0; g.shake = 0;
  g.suddenDeath = false; g.paused = false; g.drawRound = false;
  sfx.round();
}

function endRound(g, winner, reason) {
  // Guard: a round scores exactly once. A bolt already in flight when a
  // melee K.O. lands (or two bolts in one frame) must not score twice.
  if (g.phase !== 'fight') return;
  g.phase = 'roundEnd'; g.phaseT = 0;
  winner.roundsWon += 1;
  winner.state = 'win'; winner.stateT = 0;
  // The loser's hit-flash must not freeze on the K.O. body: updateFighter
  // never runs in roundEnd, so clear it here (white "pill" body otherwise).
  g.p1.flash = 0; g.p2.flash = 0;
  g.banner = reason === 'time' ? 'TIME!' : 'K.O.!';
  g.bannerColor = winner.def.accent;
  g.bannerSub = winner.def.name + ' takes round ' + g.round;
  g.shake = 10;
  sfx.ko();
}

// Double K.O.: both fighters fall in the same frame — nobody scores and
// the same round is replayed instead of awarding it to P1 (the left one).
function endDrawRound(g) {
  if (g.phase !== 'fight') return;
  g.phase = 'roundEnd'; g.phaseT = 0;
  g.drawRound = true;
  g.p1.flash = 0; g.p2.flash = 0;
  g.banner = 'DOUBLE K.O.!'; g.bannerColor = '#ffd23f';
  g.bannerSub = 'Round ' + g.round + ' replayed — no score';
  g.shake = 10;
  sfx.ko();
}

function endMatch(g, winner) {
  g.phase = 'matchEnd'; g.phaseT = 0; g.winner = winner;
  sfx.win();
}

function spawnSparks(g, x, y, color, n, heavy) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (heavy ? 7 : 4) * (0.5 + Math.random());
    g.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
      life: heavy ? 22 : 14, max: heavy ? 22 : 14,
      size: heavy ? 11 : 6, color, shape: 'spark', rot: a,
    });
  }
}

function spawnBolt(g, f) {
  const y = f.y - 96;
  const x = f.x + f.facing * 46;
  g.projectiles.push({
    x, y, vx: f.facing * f.attack.speed, owner: f, color: f.def.boltColor,
    damage: f.attack.damage, dead: false,
  });
  sfx.bolt();
}

function updateProjectiles(g) {
  // A round already decided this frame must not be decided again by a bolt.
  if (g.phase !== 'fight') return;
  for (const p of g.projectiles) {
    p.x += p.vx;
    if (Math.random() < 0.4) g.particles.push({
      x: p.x, y: p.y + (Math.random() - 0.5) * 16, vx: -p.vx * 0.1, vy: 0,
      life: 10, max: 10, size: 4, color: p.color, shape: 'ember', rot: 0,
    });
    const foe = p.owner === g.p1 ? g.p2 : g.p1;
    const hit = p.x > foe.x - 34 && p.x < foe.x + 34 && p.y > foe.y - 132 && p.y < foe.y;
    if (hit) {
      p.dead = true;
      const res = applyHit(foe, p.damage, 5, p.owner);
      spawnSparks(g, p.x, p.y, p.color, 12, false);
      if (res === 'blocked') sfx.block(); else sfx.hit();
      g.hitstop = 4;
      if (res === 'ko') endRound(g, p.owner, 'ko');
      else if (g.suddenDeath && res === 'hit') {
        // Sudden death: the next clean hit wins the round.
        foe.state = 'ko'; foe.stateT = 0;
        endRound(g, p.owner, 'ko');
      }
    }
    if (p.x < 0 || p.x > VIEW_W) p.dead = true;
  }
  g.projectiles = g.projectiles.filter((p) => !p.dead);
}

function updateParticles(g) {
  for (const p of g.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.life -= 1;
  }
  g.particles = g.particles.filter((p) => p.life > 0);
  // Ambient embers (left) and snowflakes (right) drifting over the stage.
  if (g.t % 6 === 0) {
    g.particles.push({ x: 60 + Math.random() * 260, y: GROUND_Y, vx: (Math.random() - 0.5) * 0.6, vy: -1.2 - Math.random(), life: 90, max: 90, size: 3, color: '#ff9a3d', shape: 'ember', rot: 0 });
    g.particles.push({ x: 960 + Math.random() * 280, y: -10, vx: (Math.random() - 0.5) * 0.8, vy: 0.9 + Math.random(), life: 160, max: 160, size: 2.5, color: '#d8f6ff', shape: 'flake', rot: 0 });
  }
  if (g.particles.length > 220) g.particles.splice(0, g.particles.length - 220);
}

// Apply one melee hit's damage and effects without deciding the round.
// Returns 'hit' | 'blocked' | 'ko' — the caller decides the round, so a
// simultaneous trade can land both hits before either is scored.
function applyMeleeHit(g, attacker, foe) {
  attacker.hasHit = true;
  const heavy = attacker.attackKind === 'heavy';
  const res = applyHit(foe, attacker.attack.damage, attacker.attack.knock, attacker, { chip: heavy ? 2 : 1, launch: heavy });
  attacker.meter = Math.min(MAX_METER, attacker.meter + attacker.attack.meter);
  const hx = foe.x - attacker.facing * 30;
  if (res === 'blocked') { spawnSparks(g, hx, foe.y - 90, '#9be8ff', 8, false); sfx.block(); g.hitstop = Math.max(g.hitstop, 3); }
  else {
    spawnSparks(g, hx, foe.y - 90, heavy ? '#ffd23f' : '#ffffff', heavy ? 18 : 10, heavy);
    if (heavy) sfx.heavyHit(); else sfx.hit();
    g.hitstop = Math.max(g.hitstop, attacker.attack.hitstop);
    g.shake = heavy ? 9 : 4;
  }
  return res;
}

// Resolve one melee attack landing. Returns true when it connected.
function resolveAttack(g, attacker, foe) {
  if (!attackHits(attacker, foe)) return false;
  const res = applyMeleeHit(g, attacker, foe);
  if (res === 'ko') endRound(g, attacker, 'ko');
  else if (g.suddenDeath && res === 'hit') {
    // Sudden death: the next clean hit wins the round (chip does not).
    foe.state = 'ko'; foe.stateT = 0;
    endRound(g, attacker, 'ko');
  }
  return true;
}

// Resolve the melee of one frame for both fighters. Both attacks are
// tested BEFORE either is applied, so two attacks active in the same
// frame trade instead of the first one cancelling the second: whoever
// pressed first no longer decides a symmetric exchange, and P1 no longer
// always wins a same-frame clash.
function resolveMelee(g) {
  const hit1 = attackHits(g.p1, g.p2);
  const hit2 = attackHits(g.p2, g.p1);
  if (!hit1 && !hit2) return;
  if (hit1 && hit2) {
    const res1 = applyMeleeHit(g, g.p1, g.p2);
    const res2 = applyMeleeHit(g, g.p2, g.p1);
    // Clash burst at the midpoint between the fighters.
    spawnSparks(g, (g.p1.x + g.p2.x) / 2, g.p1.y - 90, '#ffd23f', 16, true);
    g.hitstop = Math.max(g.hitstop, 8); g.shake = 9;
    if (res1 === 'ko' && res2 === 'ko') { endDrawRound(g); return; }
    if (res1 === 'ko') { endRound(g, g.p1, 'ko'); return; }
    if (res2 === 'ko') { endRound(g, g.p2, 'ko'); return; }
    if (g.suddenDeath) {
      // Both landed clean in sudden death at once: neither was first,
      // so the round is replayed rather than handed to either side.
      if (res1 === 'hit' && res2 === 'hit') { endDrawRound(g); return; }
      if (res1 === 'hit') { g.p2.state = 'ko'; g.p2.stateT = 0; endRound(g, g.p1, 'ko'); return; }
      if (res2 === 'hit') { g.p1.state = 'ko'; g.p1.stateT = 0; endRound(g, g.p2, 'ko'); }
    }
    return;
  }
  if (hit1) resolveAttack(g, g.p1, g.p2);
  else resolveAttack(g, g.p2, g.p1);
}

export function updateGame(g, input, dt) {
  // Pause (P / Esc) freezes everything, timer included, in any phase.
  if (input.pausePressed()) { g.paused = !g.paused; }
  if (g.paused) { input.endFrame(); return; }
  g.t += dt;
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 0.6);
  updateParticles(g);

  if (g.phase === 'menu') {
    // Idle fighters sway on the stage behind the title.
    g.p1.facing = 1; g.p2.facing = -1;
    if (input.startPressed()) { startMatch(g); }
    input.endFrame();
    return;
  }

  if (g.phase === 'intro') {
    g.phaseT += dt;
    if (g.phaseT > 70) { g.phase = 'fight'; g.phaseT = 0; }
    input.endFrame();
    return;
  }

  if (g.phase === 'roundEnd') {
    g.phaseT += dt;
    if (g.phaseT > 130) {
      if (g.drawRound) { g.drawRound = false; startRound(g); }
      else if (g.p1.roundsWon >= 2) endMatch(g, g.p1);
      else if (g.p2.roundsWon >= 2) endMatch(g, g.p2);
      else { g.round += 1; startRound(g); }
    }
    input.endFrame();
    return;
  }

  if (g.phase === 'matchEnd') {
    g.phaseT += dt;
    if (input.restartPressed()) startMatch(g);
    input.endFrame();
    return;
  }

  // phase === 'fight'
  if (input.restartPressed()) { startMatch(g); input.endFrame(); return; }
  if (g.hitstop > 0) { g.hitstop -= dt; input.endFrame(); return; }

  // In sudden death the timer stays at 0 — it must never go negative.
  if (!g.suddenDeath) g.timer -= dt / 60;
  if (g.timer <= 0 && !g.suddenDeath) {
    g.timer = 0;
    if (g.p1.hp === g.p2.hp) {
      // Sudden death: equal HP at time — the next clean hit wins the
      // round. Nobody is shown K.O. at full HP and nobody wins for
      // standing further left.
      g.suddenDeath = true;
      g.banner = 'SUDDEN DEATH!'; g.bannerSub = 'Next hit wins the round';
      sfx.round();
      input.endFrame();
      return;
    }
    // Timeout: higher HP wins. The equal-HP fallback below is defensive
    // only — in normal play equal HP enters sudden death first, and the
    // timeout block never runs while sudden death is on.
    const winner = g.p1.hp === g.p2.hp ? (g.p1.x < g.p2.x ? g.p1 : g.p2) : (g.p1.hp > g.p2.hp ? g.p1 : g.p2);
    const loser = winner === g.p1 ? g.p2 : g.p1;
    loser.state = 'ko'; loser.stateT = 0;
    endRound(g, winner, 'time');
    input.endFrame();
    return;
  }

  const i1 = readPlayer(input, KEYS_P1, g.p1.facing);
  const i2 = readPlayer(input, KEYS_P2, g.p2.facing);
  updateFighter(g.p1, g.p2, i1, dt);
  updateFighter(g.p2, g.p1, i2, dt);
  separateBodies(g.p1, g.p2);

  // Bolt projectiles spawn when the cast reaches its startup.
  for (const f of [g.p1, g.p2]) {
    if (f.state === 'attack' && f.attackKind === 'bolt' && f.stateT >= f.attack.startup && !g.boltSpawned.has(f)) {
      g.boltSpawned.add(f);
      spawnBolt(g, f);
    }
    if (f.state !== 'attack') g.boltSpawned.delete(f);
  }

  resolveMelee(g);
  updateProjectiles(g);
  input.endFrame();
}

// Step frozen-pose particles forward so they do not all sit on one
// point: in a frozen pose (?shot=) particles never move, so 24 sparks
// spawned at one spot read as a single dot. A few manual steps spread
// them into a real burst.
function settleSparks(g, steps) {
  for (let s = 0; s < steps; s++) {
    for (const p of g.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.life -= 1; }
  }
  g.particles = g.particles.filter((p) => p.life > 0);
}

// Deterministic poses for the 4 screenshots (?shot=1..4). Real game state, no edits.
export function applyShot(g, n) {
  g.phase = 'fight'; g.phaseT = 0;
  if (n === 1) {
    g.phase = 'menu';
    // Wide stance: the title text column stays clear of the fighters' heads.
    g.p1.x = 330; g.p2.x = 950; g.p1.hp = 100; g.p2.hp = 100;
    g.p1.state = 'idle'; g.p2.state = 'idle';
    return;
  }
  if (n === 2) {
    // Mid-fight clash: both attacking, sparks between them, health already dented.
    g.p1.x = 560; g.p2.x = 680; g.p1.hp = 72; g.p2.hp = 58;
    g.p1.meter = 64; g.p2.meter = 41; g.timer = 47; g.round = 1;
    startAttackPose(g.p1, 'heavy'); startAttackPose(g.p2, 'jab');
    spawnSparks(g, 620, 520, '#ffd23f', 24, true);
    settleSparks(g, 8);
    return;
  }
  if (n === 3) {
    // Specials in flight: ember-bolt and frost-shard crossing the arena.
    g.p1.x = 380; g.p2.x = 900; g.p1.hp = 84; g.p2.hp = 77;
    g.p1.meter = 22; g.p2.meter = 18; g.timer = 33; g.round = 2;
    g.p1.roundsWon = 1;
    g.projectiles.push({ x: 560, y: 516, vx: 6.5, owner: g.p1, color: '#ff9a3d', damage: 10, dead: false });
    g.projectiles.push({ x: 740, y: 500, vx: -9.5, owner: g.p2, color: '#9be8ff', damage: 10, dead: false });
    // Casters mid-cast, not idle: the bolts visibly come from them.
    startAttackPose(g.p1, 'bolt'); startAttackPose(g.p2, 'bolt');
    return;
  }
  // 4: K.O. — Bram wins the round, Sable down, banner up.
  g.p1.x = 600; g.p2.x = 700; g.p1.hp = 46; g.p2.hp = 0;
  g.p1.meter = 80; g.p2.meter = 30; g.timer = 21; g.round = 2;
  g.p1.roundsWon = 1; g.p2.roundsWon = 1;
  g.p2.state = 'ko'; g.p2.stateT = 0;
  g.p1.state = 'win'; g.p1.stateT = 0;
  g.phase = 'roundEnd'; g.phaseT = 10;
  g.banner = 'K.O.!'; g.bannerColor = '#ffd23f'; g.bannerSub = 'BRAM takes round 2';
  spawnSparks(g, 690, 520, '#ffd23f', 20, true);
  settleSparks(g, 8);
}

function startAttackPose(f, kind) {
  // Set an attack pose from the fighter's real move table, so the
  // screenshot shows a genuine mid-swing frame, not a fake.
  f.attack = moveFor(f.def, kind);
  f.attackKind = kind;
  f.state = 'attack';
  f.stateT = f.attack.startup; // first active frame
  f.hasHit = true; // pose only: do not land a hit while posing
}
