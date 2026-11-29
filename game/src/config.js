// config.js — one clear job: every tunable number and the two fighters' identity.
// Ember vs Rime: an original duel at the Frozen Forge. No borrowed characters.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_TIME = 60;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.2;
export const JUMP_SPEED = 14.5;

// Move table: distinct reach / speed / recovery per move — the match-up to learn.
// startup/active/recovery are frames at 60fps.
export const MOVES = {
  jab:   { startup: 6,  active: 4, recovery: 10, range: 74,  damage: 6,  knock: 3.5, hitstop: 4, meter: 9 },
  heavy: { startup: 14, active: 5, recovery: 20, range: 102, damage: 14, knock: 7,   hitstop: 8, meter: 14 },
  bolt:  { startup: 12, active: 2, recovery: 18, range: 0,   damage: 10, knock: 5,   hitstop: 5, meter: -50, projectile: true },
};

export const FIGHTERS = [
  {
    id: 'bram', name: 'BRAM', title: 'the Ember Smith',
    color: '#ff7a2f', dark: '#a83c0e', skin: '#e8b98a', accent: '#ffd23f',
    hp: MAX_HP, walk: 3.8, jump: 13.5, weight: 1.15,
    // Bram: slow, bulky, heavy hammer hits hardest, bolt is a slow fireball.
    jabDamage: 6, heavyDamage: 16, heavyRange: 112, boltSpeed: 6.5, boltColor: '#ff9a3d',
    blurb: 'Slow hammer. Every heavy swing can end a round.',
  },
  {
    id: 'sable', name: 'SABLE', title: 'the Frost Duelist',
    color: '#59d6ff', dark: '#1b6f9e', skin: '#dfe9f2', accent: '#b8f3ff',
    hp: MAX_HP, walk: 4.8, jump: 15.5, weight: 0.9,
    // Sable: fast, slim, quick rapier, bolt is a fast ice shard.
    jabDamage: 5, heavyDamage: 12, heavyRange: 96, boltSpeed: 9.5, boltColor: '#9be8ff',
    blurb: 'Fast rapier. Win with speed, not strength.',
  },
];

export function moveFor(fighter, kind) {
  const base = MOVES[kind];
  const m = { ...base };
  if (kind === 'jab') m.damage = fighter.jabDamage;
  if (kind === 'heavy') { m.damage = fighter.heavyDamage; m.range = fighter.heavyRange; }
  if (kind === 'bolt') m.speed = fighter.boltSpeed;
  return m;
}
