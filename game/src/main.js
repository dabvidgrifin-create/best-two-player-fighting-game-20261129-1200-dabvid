// main.js — one clear job: boot the canvas, run the 60fps loop, wire input/audio.
// Exposes window.__game for automated playtests (state, phase, winner).
import { createInput } from './input.js';
import { createGame, updateGame, applyShot, startMatch } from './game.js';
import { render } from './render.js';
import { ensureAudio, startMusic } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
const game = createGame();

// Screenshot poses: ?shot=1 menu, 2 clash, 3 specials, 4 K.O.
// A posed shot freezes the simulation so the frame the maker chose is
// exactly the frame the screenshot shows (no drift between pose and capture).
const shot = Number(new URLSearchParams(location.search).get('shot') || 0);
const frozenPose = shot >= 1 && shot <= 4;
if (frozenPose) applyShot(game, shot);

// Test hook: playtests read phase / hp / winner without touching the DOM.
window.__game = {
  get phase() { return game.phase; },
  get round() { return game.round; },
  get timer() { return game.timer; },
  get p1hp() { return game.p1.hp; },
  get p2hp() { return game.p2.hp; },
  get p1wins() { return game.p1.roundsWon; },
  get p2wins() { return game.p2.roundsWon; },
  get winner() { return game.winner ? game.winner.def.name : null; },
  get banner() { return game.banner; },
  state() {
    return {
      phase: game.phase, round: game.round, timer: +game.timer.toFixed(2),
      p1: { hp: game.p1.hp, x: Math.round(game.p1.x), state: game.p1.state, wins: game.p1.roundsWon },
      p2: { hp: game.p2.hp, x: Math.round(game.p2.x), state: game.p2.state, wins: game.p2.roundsWon },
      winner: game.winner ? game.winner.def.name : null,
      projectiles: game.projectiles.length,
      paused: game.paused, suddenDeath: game.suddenDeath,
    };
  },
  // Automation helpers: drive a player without a real keyboard.
  press(code) { input.inject(code); },
  release(code) { input.release(code); },
};

canvas.addEventListener('pointerdown', () => {
  ensureAudio(); startMusic();
  if (game.phase === 'menu') startMatch(game);
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' || e.code === 'Space') { ensureAudio(); startMusic(); }
});

let last = performance.now();
let acc = 0;
function frame(now) {
  const dtMs = Math.min(100, now - last);
  last = now;
  acc += dtMs;
  // Fixed 60fps steps so combat timing is identical on every machine.
  // A frozen screenshot pose skips simulation: the posed frame is the shot.
  while (acc >= 1000 / 60) {
    if (!frozenPose) updateGame(game, input, 1);
    acc -= 1000 / 60;
  }
  render(ctx, game, game.t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
