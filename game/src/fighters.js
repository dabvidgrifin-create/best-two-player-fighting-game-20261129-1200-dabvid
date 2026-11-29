// fighters.js — one clear job: a fighter's body, physics and combat state machine.
// States: idle, walk, jump, attack, block, hit, ko, win. Frames at 60fps.
import { GROUND_Y, ARENA_LEFT, ARENA_RIGHT, GRAVITY, MAX_HP, moveFor } from './config.js';
import { sfx } from './audio.js';

export const BODY_W = 58;
export const BODY_H = 132;

export function createFighter(def, x, facing) {
  return {
    def, x, y: GROUND_Y, vx: 0, vy: 0, facing,
    hp: MAX_HP, meter: 0, roundsWon: 0,
    state: 'idle', stateT: 0, attack: null, attackKind: null, hasHit: false,
    blocking: false, onGround: true, flash: 0, walkPhase: 0, hitstun: 16,
  };
}

export function resetFighter(f, x, facing) {
  f.x = x; f.y = GROUND_Y; f.vx = 0; f.vy = 0; f.facing = facing;
  f.hp = MAX_HP; f.meter = 0;
  f.state = 'idle'; f.stateT = 0; f.attack = null; f.attackKind = null; f.hasHit = false;
  f.blocking = false; f.onGround = true; f.flash = 0; f.hitstun = 16;
}

export function startAttack(f, kind) {
  if (f.state === 'ko' || f.state === 'win') return false;
  if (kind === 'bolt' && f.meter < 50) return false;
  f.attack = moveFor(f.def, kind);
  f.attackKind = kind;
  if (kind === 'bolt') f.meter -= 50;
  f.state = 'attack'; f.stateT = 0; f.hasHit = false; f.vx = 0;
  return true;
}

// Is this fighter's attack in its active frames right now?
export function attackActive(f) {
  if (f.state !== 'attack' || !f.attack) return false;
  const t = f.stateT;
  return t >= f.attack.startup && t < f.attack.startup + f.attack.active;
}

// The attack's reach rectangle, in world coordinates.
export function attackRect(f) {
  const m = f.attack;
  const reach = m.range;
  const x0 = f.facing === 1 ? f.x + BODY_W / 2 : f.x - BODY_W / 2 - reach;
  return { x: x0, y: f.y - 118, w: reach, h: 72 };
}

export function bodyRect(f) {
  return { x: f.x - BODY_W / 2, y: f.y - BODY_H, w: BODY_W, h: BODY_H };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function attackHits(f, foe) {
  if (!attackActive(f) || f.hasHit || f.attackKind === 'bolt') return false;
  return rectsOverlap(attackRect(f), bodyRect(foe));
}

// Apply a hit to `foe`. Returns 'hit' | 'blocked' | 'ko'.
export function applyHit(foe, dmg, knock, attacker, opts = {}) {
  const blocked = foe.blocking && foe.onGround && foe.state !== 'attack' && foe.state !== 'hit';
  if (blocked) {
    foe.hp = Math.max(1, foe.hp - (opts.chip ?? 1));
    foe.vx = attacker.facing * 2.5 / foe.def.weight;
    foe.state = 'hit'; foe.stateT = 0; foe.flash = 6; foe.hitstun = 8;
    return 'blocked';
  }
  foe.hp = Math.max(0, foe.hp - dmg);
  // Knockback is divided by weight: the heavy BRAM (1.15) is thrown less
  // far than the light SABLE (0.9), not the other way round.
  foe.vx = attacker.facing * knock / foe.def.weight;
  foe.vy = opts.launch ? -6 : 0;
  if (foe.hp <= 0) { foe.state = 'ko'; foe.stateT = 0; }
  else { foe.state = 'hit'; foe.stateT = 0; }
  foe.flash = 8;
  // Hitstun: 14 frames light, 20 heavy (heavy launches, see opts.launch).
  foe.hitstun = opts.launch ? 20 : 14;
  return foe.hp <= 0 ? 'ko' : 'hit';
}

// One fighter's per-frame update. `intent` comes from input.js; `foe` for facing.
export function updateFighter(f, foe, intent, dt) {
  f.stateT += dt;
  if (f.flash > 0) f.flash -= dt;
  f.facing = foe.x >= f.x ? 1 : -1;

  if (f.state === 'ko' || f.state === 'win') {
    f.vx *= 0.8;
  } else if (f.state === 'hit') {
    // Hitstun: 14 frames light, 20 heavy — set by applyHit via f.hitstun.
    if (f.stateT > (f.hitstun || 16)) { f.state = 'idle'; f.stateT = 0; }
    f.vx *= 0.86;
  } else if (f.state === 'attack') {
    const total = f.attack.startup + f.attack.active + f.attack.recovery;
    if (f.stateT >= total) { f.state = 'idle'; f.stateT = 0; f.attack = null; }
    f.vx = 0;
  } else if (f.state === 'jump') {
    f.blocking = false;
    // Air control: steer the jump left/right (retreat or chase mid-air).
    if (intent.move !== 0) f.vx = intent.move * f.def.walk * 0.8;
    // Air jab: a shorter, weaker jab in the air — jump-ins exist now.
    if (intent.jab) {
      const airVx = f.vx;
      startAttack(f, 'jab');
      if (f.attack) { f.attack.damage = Math.max(2, f.attack.damage - 2); f.attack.range = 60; }
      f.vx = airVx;
    }
  } else {
    // Free: walk / jump / block / start attacks.
    // Block is S / ↓ only — holding back walks away instead of blocking.
    f.blocking = Boolean(intent.block) && f.onGround;
    if (f.blocking) {
      f.state = 'block'; f.vx = 0;
    } else if (intent.jump && f.onGround) {
      f.vy = -f.def.jump; f.onGround = false; f.state = 'jump'; sfx.jump();
    } else if (intent.move !== 0 && f.onGround) {
      f.state = 'walk';
      f.vx = intent.move * f.def.walk;
      f.walkPhase += dt * 0.22;
    } else if (f.onGround) {
      f.state = 'idle'; f.vx = 0;
    }
    if (f.state !== 'jump' && intent.jab) startAttack(f, 'jab');
    else if (f.state !== 'jump' && intent.heavy) startAttack(f, 'heavy');
    else if (f.state !== 'jump' && intent.bolt) startAttack(f, 'bolt');
  }

  // Physics.
  f.vy += GRAVITY * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= GROUND_Y) { f.y = GROUND_Y; f.vy = 0; f.onGround = true; if (f.state === 'jump') f.state = 'idle'; }
  else f.onGround = false;
  if (f.x < ARENA_LEFT + BODY_W / 2) f.x = ARENA_LEFT + BODY_W / 2;
  if (f.x > ARENA_RIGHT - BODY_W / 2) f.x = ARENA_RIGHT - BODY_W / 2;
}

// Keep bodies from overlapping: push the pair apart. 70 px keeps the
// 1.3x-drawn bodies (~75 px wide) from visually merging in a clinch.
export function separateBodies(a, b) {
  const min = 70;
  const d = b.x - a.x;
  if (Math.abs(d) < min && Math.abs(a.y - b.y) < BODY_H) {
    const push = (min - Math.abs(d)) / 2;
    const dir = d >= 0 ? 1 : -1;
    a.x -= dir * push; b.x += dir * push;
  }
}
