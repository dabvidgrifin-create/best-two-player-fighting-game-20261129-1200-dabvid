# Ember vs Rime — Duel at the Frozen Forge

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/dabvidgrifin-create/best-two-player-fighting-game-20261129-1200-dabvid/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/dabvidgrifin-create/best-two-player-fighting-game-20261129-1200-dabvid/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game that runs offline in a desktop
browser from its own static files. Two players, one keyboard, one arena:
the Frozen Forge, where fire meets ice.

**BRAM, the Ember Smith** — slow, bulky, heavy hammer (16 damage), slow
ember-bolt. **SABLE, the Frost Duelist** — fast rapier, quick feet, fast
frost-shard. First to win 2 rounds takes the match; 60 seconds a round.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network, no build step, no libraries.

| | P1 — BRAM | P2 — SABLE |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab | F | K |
| Heavy | G | L |
| Special (50 meter) | E — ember-bolt | O — frost-shard |

Enter (or click) starts the fight. R restarts the match at any time.
P (or Esc) pauses. Holding away from the opponent walks backwards
(block is S / ↓ only, so retreat and zoning work); jumps can be steered
in the air, and a jab works in the air too (shorter, weaker).

## The fight

- **Three moves each**, with distinct reach, startup and recovery: jab
  (fast, short), heavy (slow, long, launches), bolt (a projectile that costs
  50 meter; meter builds when your hits land).
- **Block** to cut damage to chip (1–2 HP), **hitstop** freezes the action
  on every connect, **knockback** (divided by weight, so heavy BRAM is
  thrown less far than light SABLE), hit sparks, screen shake and
  synthesized sound effects (WebAudio, no audio files) plus a quiet
  background drone.
- **Trades**: two attacks landing in the same frame both connect — neither
  is cancelled by the other's hit, and a double K.O. replays the round.
- **Rounds**: K.O. or timeout (higher HP wins), best of 3, round pips and a
  60-second timer on the HUD, plus health and meter bars for both fighters.
  Equal HP at time means sudden death — the next clean hit wins the round.

## Layout

- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/`
  to the output and writes `dossier.json` (Node 22+, standard library only).
- `game/index.html` — the page; `game/src/` is split by job:
  `config.js` (fighters and the move table), `input.js` (shared keyboard),
  `audio.js` (synthesized SFX), `fighters.js` (combat state machine),
  `render.js` (stage, fighters, HUD), `game.js` (match flow, projectiles,
  particles, screenshot poses), `main.js` (boot and the 60 fps loop).
- `screenshots/` — four real renders of the game: title, clash, specials
  in flight, K.O. (`?shot=1..4` reproduces each pose from live game state).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Playtest

Headless-Chrome playtest (CDP keyboard input for both players): menu →
fight → full match, BRAM 2–0, 0 console errors, 0 failed requests.
Simultaneous jabs trade (both fighters lose HP), sudden death at 100/100
ends on the next clean hit, back-step moves the fighter, P pauses with the
timer frozen, air jab lands for reduced damage, K.O. body stays blue.
`main.ts` run twice into temp copies: byte-identical output, dossier
311 067 bytes, sha256 `709e02a3…`. Screenshots were retaken from the
same build after the fixes.

## License

MIT — see `LICENSE`.
