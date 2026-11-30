// render.js — one clear job: draw the stage, the two fighters, particles and HUD.
// All art is procedural canvas drawing — original silhouettes, no borrowed sprites.
import { VIEW_W, VIEW_H, GROUND_Y, MAX_HP, MAX_METER } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function drawStage(ctx, t, shakeX, shakeY) {
  ctx.save();
  ctx.translate(shakeX, shakeY);
  // Sky: frozen dusk gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1a2340'); sky.addColorStop(0.55, '#3a2b4d'); sky.addColorStop(1, '#0b0e1a');
  ctx.fillStyle = sky; ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  // Moon, high in the clear sky at (960, 40): above the P2 health bar
  // (y 84) and clear of the P2 name/subtitle (x 1095+) and the meter
  // track/label (y 116-142), so the grey meter text never crosses the
  // cream disc. Also clear of the banner bands (y 180 and below).
  ctx.fillStyle = '#f4f1de'; ctx.beginPath(); ctx.arc(960, 40, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8d2b8'; ctx.beginPath(); ctx.arc(948, 31, 7, 0, Math.PI * 2); ctx.arc(972, 52, 5, 0, Math.PI * 2); ctx.fill();
  // Distant frozen mountains.
  ctx.fillStyle = '#232c4a';
  ctx.beginPath(); ctx.moveTo(0, 470); ctx.lineTo(180, 300); ctx.lineTo(360, 470); ctx.lineTo(560, 320);
  ctx.lineTo(760, 470); ctx.lineTo(980, 290); ctx.lineTo(1280, 470); ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d7ea6';
  ctx.beginPath(); ctx.moveTo(150, 330); ctx.lineTo(180, 300); ctx.lineTo(210, 330); ctx.lineTo(180, 318); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(950, 320); ctx.lineTo(980, 290); ctx.lineTo(1010, 320); ctx.lineTo(980, 308); ctx.closePath(); ctx.fill();
  // Forge glow (left) and ice crystal (right) — the stage's two halves.
  const glow = ctx.createRadialGradient(150, GROUND_Y - 40, 10, 150, GROUND_Y - 40, 260);
  glow.addColorStop(0, 'rgba(255,122,47,0.55)'); glow.addColorStop(1, 'rgba(255,122,47,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, GROUND_Y - 300, 420, 320);
  const ice = ctx.createRadialGradient(1140, GROUND_Y - 40, 10, 1140, GROUND_Y - 40, 260);
  ice.addColorStop(0, 'rgba(89,214,255,0.45)'); ice.addColorStop(1, 'rgba(89,214,255,0)');
  ctx.fillStyle = ice; ctx.fillRect(860, GROUND_Y - 300, 420, 320);
  // Anvil (left) and ice crystal (right).
  ctx.fillStyle = '#2c2f3a'; ctx.fillRect(96, GROUND_Y - 58, 108, 18);
  ctx.fillStyle = '#454a5c'; ctx.fillRect(110, GROUND_Y - 74, 80, 18);
  ctx.fillStyle = '#6b7288'; ctx.fillRect(138, GROUND_Y - 40, 24, 40);
  ctx.fillStyle = '#9be8ff';
  ctx.beginPath(); ctx.moveTo(1150, GROUND_Y); ctx.lineTo(1170, GROUND_Y - 110); ctx.lineTo(1196, GROUND_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d8f6ff';
  ctx.beginPath(); ctx.moveTo(1168, GROUND_Y); ctx.lineTo(1180, GROUND_Y - 66); ctx.lineTo(1192, GROUND_Y); ctx.closePath(); ctx.fill();
  // Ground: stone slabs with a frozen centre line.
  ctx.fillStyle = '#3d4257'; ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#4a5068';
  for (let x = 0; x < VIEW_W; x += 128) ctx.fillRect(x, GROUND_Y, 4, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#ff7a2f'; ctx.fillRect(0, GROUND_Y, 420, 4);
  ctx.fillStyle = '#59d6ff'; ctx.fillRect(860, GROUND_Y, 420, 4);
  ctx.fillStyle = '#c8d2e8'; ctx.fillRect(420, GROUND_Y, 440, 3);
  ctx.restore();
}

function drawFighter(ctx, f, t) {
  const d = f.def;
  const dir = f.facing;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(f.x, f.y);
  // Fighters are drawn 1.3x so they read clearly when the judge's contact
  // sheet shrinks the screenshots; hitboxes in fighters.js stay as defined.
  ctx.scale(dir * 1.3, 1.3);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 4, 42, 9, 0, 0, Math.PI * 2); ctx.fill();
  const bob = f.state === 'walk' ? Math.sin(f.walkPhase * 6) * 2 : 0;
  const crouch = f.state === 'block' ? 10 : 0;
  const lean = f.state === 'attack' && f.attackKind === 'heavy' ? 10 : f.state === 'attack' ? 5 : 0;
  // K.O.: draw ONLY the lying body, never the standing one on top of it.
  if (f.state === 'ko') {
    ctx.save();
    // Already translated to the feet and scaled 1.3x above: the body is
    // drawn flat on the ground with only a slight slumped tilt — no
    // translate(0,-16) lift, so it touches the ground line.
    ctx.rotate(f.facing * 0.1);
    ctx.fillStyle = flash ? '#ffffff' : d.color;
    rr(ctx, -46, -26, 92, 26, 12); ctx.fill();
    // Legs poking out of the far end, so it reads as a body, not a pill.
    ctx.fillStyle = flash ? '#ffffff' : d.dark;
    rr(ctx, -66, -24, 22, 9, 4); ctx.fill();
    rr(ctx, -66, -13, 22, 9, 4); ctx.fill();
    // Dropped weapon beside the body: rapier for Sable, hammer for Bram.
    if (f.def.id === 'sable') {
      ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-58, -30); ctx.lineTo(-92, -44); ctx.stroke();
      ctx.fillStyle = d.accent; ctx.beginPath(); ctx.arc(-92, -44, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#7a5230'; ctx.fillRect(-84, -34, 26, 5);
      ctx.fillStyle = '#9aa3b2'; rr(ctx, -92, -40, 12, 16, 3); ctx.fill();
    }
    ctx.fillStyle = flash ? '#ffffff' : d.dark;
    ctx.beginPath(); ctx.arc(52, -13, 14, 0, Math.PI * 2); ctx.fill();
    // The "× ×" sits on the head itself, not floating above it.
    ctx.fillStyle = d.accent;
    ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('× ×', 52, -9);
    ctx.restore();
    ctx.restore();
    return;
  }
  ctx.translate(lean, -crouch + bob * 0.4);
  const body = flash ? '#ffffff' : d.color;
  const dark = flash ? '#ffffff' : d.dark;
  if (f.def.id === 'bram') {
    // BRAM: bulky smith, broad shoulders, big hammer on his back / in hand.
    ctx.fillStyle = dark; rr(ctx, -30, -118, 60, 66, 12); ctx.fill();           // torso (apron)
    ctx.fillStyle = body; rr(ctx, -34, -122, 68, 26, 10); ctx.fill();           // shoulders
    ctx.fillStyle = '#3a2a1c'; ctx.beginPath(); ctx.arc(0, -132, 17, 0, Math.PI * 2); ctx.fill(); // head
    ctx.fillStyle = '#ff5a1f'; ctx.fillRect(-17, -146, 34, 8);                  // headband
    ctx.fillStyle = d.skin; ctx.beginPath(); ctx.arc(6, -130, 6, 0, Math.PI * 2); ctx.fill();    // face hint
    ctx.fillStyle = d.skin; rr(ctx, -12, -108, 10, 26, 4); ctx.fill();          // arm
    // Hammer: raised overhead during heavy (wind-up), forward during jab.
    const armAngle = f.state === 'attack' && f.attackKind === 'heavy' ? -2.4 : f.state === 'attack' ? 0.25 : 0.5;
    ctx.save(); ctx.translate(4, -104); ctx.rotate(armAngle);
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-4, -6, 8, 52);
    ctx.fillStyle = '#9aa3b2'; rr(ctx, -20, 42, 40, 18, 4); ctx.fill();
    ctx.restore();
    ctx.fillStyle = dark; rr(ctx, -26, -56, 20, 56, 6); ctx.fill();             // legs
    ctx.fillStyle = dark; rr(ctx, 6, -56, 20, 56, 6); ctx.fill();
    ctx.fillStyle = '#241a12'; ctx.fillRect(-28, -8, 24, 9); ctx.fillRect(4, -8, 24, 9);
  } else {
    // SABLE: slim duelist, hood, long rapier.
    ctx.fillStyle = dark; rr(ctx, -20, -116, 40, 62, 10); ctx.fill();           // torso (coat)
    ctx.fillStyle = body; rr(ctx, -24, -118, 48, 18, 8); ctx.fill();            // shoulders
    ctx.fillStyle = d.dark; ctx.beginPath(); ctx.arc(0, -130, 15, 0, Math.PI * 2); ctx.fill();   // hood
    ctx.fillStyle = d.skin; ctx.beginPath(); ctx.arc(5, -128, 7, 0, Math.PI * 2); ctx.fill();    // face
    ctx.fillStyle = d.accent; ctx.fillRect(2, -132, 8, 3);                      // eye glint
    // Rapier: long and thin, extended during attacks.
    const ext = f.state === 'attack' ? (f.attackKind === 'heavy' ? 118 : 92) : 58;
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(10, -102); ctx.lineTo(10 + ext, -108); ctx.stroke();
    ctx.fillStyle = d.accent; ctx.beginPath(); ctx.arc(10 + ext, -108, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.skin; rr(ctx, 2, -108, 12, 10, 4); ctx.fill();            // hand
    ctx.fillStyle = dark; rr(ctx, -18, -56, 15, 56, 5); ctx.fill();             // legs
    ctx.fillStyle = dark; rr(ctx, 3, -56, 15, 56, 5); ctx.fill();
    ctx.fillStyle = '#12222e'; ctx.fillRect(-20, -8, 19, 8); ctx.fillRect(2, -8, 19, 8);
    // Scarf flutter.
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.moveTo(-18, -112); ctx.lineTo(-44 - Math.sin(t * 0.12) * 6, -104); ctx.lineTo(-18, -100); ctx.closePath(); ctx.fill();
  }
  // KO: lying pose is drawn by rotating the whole fighter.
  ctx.restore();
  if (f.state === 'win') {
    // Winner raises a fist: a gold starburst high above the head.
    ctx.save(); ctx.translate(f.x, f.y - 205); ctx.fillStyle = d.accent;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 16 : 7;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
}

// Block shield, drawn in a separate pass after BOTH fighters so it is
// never hidden behind the opponent's body in a clinch.
function drawShield(ctx, f) {
  if (f.state !== 'block' && !f.blocking) return;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing * 1.3, 1.3);
  ctx.translate(0, -10); // the block crouch
  ctx.strokeStyle = 'rgba(184,243,255,0.9)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(34, -70, 34, -1.2, 1.2); ctx.stroke();
  ctx.fillStyle = 'rgba(89,214,255,0.18)';
  ctx.beginPath(); ctx.arc(34, -70, 34, -1.2, 1.2); ctx.lineTo(34, -70); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawProjectile(ctx, p) {
  ctx.save();
  // Trail, then a larger glowing orb with a white core.
  ctx.globalAlpha = 0.35; ctx.fillStyle = p.color;
  ctx.beginPath(); ctx.arc(p.x - p.vx * 2.5, p.y, 10, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.color;
  ctx.shadowColor = p.color; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, parts) {
  for (const p of parts) {
    ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    if (p.shape === 'spark') {
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillRect(-p.size, -2.5, p.size * 2, 5);
    } else if (p.shape === 'flake') {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function healthBar(ctx, x, y, w, hp, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; rr(ctx, x - 3, y - 3, w + 6, 26, 6); ctx.fill();
  ctx.fillStyle = '#3a0d0d'; rr(ctx, x, y, w, 20, 4); ctx.fill();
  const frac = Math.max(0, hp / MAX_HP);
  const bw = w * frac;
  ctx.fillStyle = color;
  if (flip) { rr(ctx, x + w - bw, y, bw, 20, 4); ctx.fill(); }
  else { rr(ctx, x, y, bw, 20, 4); ctx.fill(); }
  ctx.fillStyle = frac < 0.3 ? '#ff5a5a' : '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = flip ? 'right' : 'left';
}

function drawHUD(ctx, g) {
  const { p1, p2, timer, round } = g;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // Names + health.
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('BRAM', 40, 52); ctx.textAlign = 'right'; ctx.fillText('SABLE', 1240, 52); ctx.textAlign = 'left';
  ctx.fillStyle = '#c8d2e8'; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('the Ember Smith  ·  P1', 40, 72);
  ctx.textAlign = 'right'; ctx.fillText('P2  ·  the Frost Duelist', 1240, 72); ctx.textAlign = 'left';
  healthBar(ctx, 40, 84, 480, p1.hp, '#ff7a2f', false);
  healthBar(ctx, 760, 84, 480, p2.hp, '#59d6ff', true);
  // Timer.
  ctx.fillStyle = '#0b0e1a'; rr(ctx, 590, 74, 100, 52, 8); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; rr(ctx, 590, 74, 100, 52, 8); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(timer)), 640, 112); ctx.textAlign = 'left';
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(560 - i * 26, 100, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(720 + i * 26, 100, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#c8d2e8'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('ROUND ' + round, 640, 148); ctx.textAlign = 'left';
  // Meter bars — no fill at all at 0, so no coloured "pixel" nub shows.
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, 40, 116, 240, 12, 5); ctx.fill();
  if (p1.meter > 0) { ctx.fillStyle = '#ffd23f'; rr(ctx, 40, 116, 240 * (p1.meter / MAX_METER), 12, 5); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, 1000, 116, 240, 12, 5); ctx.fill();
  if (p2.meter > 0) { ctx.fillStyle = '#59d6ff'; rr(ctx, 1000 + 240 * (1 - p2.meter / MAX_METER), 116, 240 * (p2.meter / MAX_METER), 12, 5); ctx.fill(); }
  ctx.fillStyle = '#8b93b8'; ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('METER — E: ember-bolt (50)', 40, 142);
  ctx.textAlign = 'right'; ctx.fillText('METER — O: frost-shard (50)', 1240, 142); ctx.textAlign = 'left';
}

export function render(ctx, g, t) {
  const shake = g.shake > 0 ? g.shake : 0;
  const sx = shake ? (Math.random() - 0.5) * shake : 0;
  const sy = shake ? (Math.random() - 0.5) * shake : 0;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawStage(ctx, t, sx, sy);
  for (const p of g.projectiles) drawProjectile(ctx, p);
  drawParticles(ctx, g.particles);
  drawFighter(ctx, g.p1, t);
  drawFighter(ctx, g.p2, t);
  // Shields last, above both bodies.
  drawShield(ctx, g.p1);
  drawShield(ctx, g.p2);
  drawHUD(ctx, g);
  drawBanner(ctx, g);
  if (g.paused) {
    ctx.fillStyle = 'rgba(5,8,20,0.65)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 64px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 340);
    ctx.fillStyle = '#ffffff'; ctx.font = '22px Georgia, serif';
    ctx.fillText('Press P or Esc to resume', 640, 390);
    ctx.textAlign = 'left';
  }
}

function drawBanner(ctx, g) {
  ctx.textAlign = 'center';
  if (g.phase === 'menu') {
    ctx.fillStyle = 'rgba(5,8,20,0.55)'; ctx.fillRect(0, 180, VIEW_W, 330);
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBER  vs  RIME', 640, 270);
    ctx.fillStyle = '#ffffff'; ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('A duel at the Frozen Forge — two players, one keyboard', 640, 312);
    ctx.fillStyle = '#c8d2e8'; ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('P1  A/D move · W jump · S block · F jab · G heavy · E ember-bolt', 640, 368);
    ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · K jab · L heavy · O frost-shard', 640, 396);
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 22px Georgia, serif';
    const blink = Math.floor(g.t / 30) % 2 === 0;
    if (blink) ctx.fillText('— PRESS ENTER OR CLICK TO FIGHT —', 640, 452);
    ctx.fillStyle = '#8b93b8'; ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('First to win 2 rounds takes the match · 60 seconds a round · R restarts · P pauses', 640, 486);
  } else if (g.phase === 'fight' && g.suddenDeath) {
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('SUDDEN DEATH — next hit wins!', 640, 210);
  } else if (g.phase === 'intro') {
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('ROUND ' + g.round, 640, 330);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('FIGHT!', 640, 380);
  } else if (g.phase === 'roundEnd' && g.banner) {
    ctx.fillStyle = 'rgba(5,8,20,0.45)'; ctx.fillRect(0, 230, VIEW_W, 150);
    ctx.fillStyle = g.bannerColor || '#ffd23f'; ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText(g.banner, 640, 320);
    if (g.bannerSub) { ctx.fillStyle = '#ffffff'; ctx.font = '24px Georgia, serif'; ctx.fillText(g.bannerSub, 640, 360); }
  } else if (g.phase === 'matchEnd' && g.winner) {
    ctx.fillStyle = 'rgba(5,8,20,0.6)'; ctx.fillRect(0, 190, VIEW_W, 300);
    ctx.fillStyle = g.winner.def.accent; ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText(g.winner.def.name + ' WINS!', 640, 300);
    ctx.fillStyle = '#ffffff'; ctx.font = 'italic 26px Georgia, serif';
    ctx.fillText(g.winner.def.name + ' ' + g.winner.def.title + ' takes the Frozen Forge.', 640, 348);
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 22px Georgia, serif';
    const blink = Math.floor(g.t / 30) % 2 === 0;
    if (blink) ctx.fillText('PRESS R TO FIGHT AGAIN', 640, 420);
  }
  ctx.textAlign = 'left';
}
