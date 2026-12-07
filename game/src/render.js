// Drawing for Tidewater Cup: pitch, players, scoreboard and screens.

import { VIEW, PITCH, GOAL, TEAMS, LEVELS, CONTROLS_TEXT } from './config.js';
import { activePlayer, displayClock, resultText } from './world.js';

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrest(ctx, team, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-size / 2, -size / 2);
  ctx.lineTo(size / 2, -size / 2);
  ctx.lineTo(size / 2, size * 0.12);
  ctx.quadraticCurveTo(size / 2, size / 2, 0, size * 0.62);
  ctx.quadraticCurveTo(-size / 2, size / 2, -size / 2, size * 0.12);
  ctx.closePath();
  ctx.fillStyle = team.shirtDark;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = team.shirt;
  ctx.fillRect(-size / 2 + 3, -size / 2 + 3, size - 6, size * 0.34);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(size * 0.34)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(team.short, 0, size * 0.18);
  ctx.restore();
}

function drawPitch(ctx) {
  // Surround: dark apron with a dotted crowd feel.
  ctx.fillStyle = '#12283f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let x = 14; x < VIEW.width; x += 18) {
    ctx.beginPath(); ctx.arc(x, 66, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 8, 564, 2, 0, Math.PI * 2); ctx.fill();
  }
  // Mow stripes.
  const stripes = 12;
  const sw = PITCH.width / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#37b24d';
    ctx.fillRect(PITCH.left + i * sw, PITCH.top, sw + 1, PITCH.height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(PITCH.midX, PITCH.top);
  ctx.lineTo(PITCH.midX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.midX, PITCH.midY, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(PITCH.midX, PITCH.midY, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty and six-yard boxes at both ends.
  for (const side of [0, 1]) {
    const dir = side === 0 ? 1 : -1;
    const gx = side === 0 ? PITCH.left : PITCH.right;
    ctx.strokeRect(
      dir === 1 ? gx : gx - 118, PITCH.midY - 118, 118, 236,
    );
    ctx.strokeRect(
      dir === 1 ? gx : gx - 48, PITCH.midY - 58, 48, 116,
    );
    ctx.beginPath();
    ctx.arc(gx + dir * 82, PITCH.midY, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, Math.PI * 1.5],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 12, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
  drawGoal(ctx, PITCH.left, -1);
  drawGoal(ctx, PITCH.right, 1);
}

function drawGoal(ctx, gx, outward) {
  const top = PITCH.midY - GOAL.mouthHalf;
  const bottom = PITCH.midY + GOAL.mouthHalf;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(outward === 1 ? gx : gx - GOAL.depth, top, GOAL.depth, bottom - top);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let y = top + 8; y < bottom; y += 9) {
    ctx.beginPath();
    ctx.moveTo(outward === 1 ? gx : gx - GOAL.depth, y);
    ctx.lineTo(outward === 1 ? gx + GOAL.depth : gx, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  for (const gy of [top, bottom]) {
    ctx.beginPath();
    ctx.arc(gx, gy, GOAL.postRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(gx, top);
  ctx.lineTo(gx + outward * GOAL.depth, top);
  ctx.lineTo(gx + outward * GOAL.depth, bottom);
  ctx.lineTo(gx, bottom);
  ctx.stroke();
}

function drawPlayer(ctx, match, p) {
  const team = TEAMS[p.team];
  const active = match.phase === 'play' && activePlayer(match) === p;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 12, 14, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (active) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 29);
    ctx.lineTo(p.x - 6, p.y - 37);
    ctx.lineTo(p.x + 6, p.y - 37);
    ctx.closePath();
    ctx.fillStyle = '#ffd166';
    ctx.fill();
  }
  // Body: shirt circle with a darker shorts wedge toward facing.
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
  ctx.fillStyle = team.shirt;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = team.shirtDark;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, p.facing === 1 ? -0.7 : Math.PI - 0.7, p.facing === 1 ? 0.7 : Math.PI + 0.7);
  ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.fillStyle = team.shorts;
  ctx.fill();
  // Head and number.
  ctx.beginPath();
  ctx.arc(p.x, p.y - 1, 5.4, 0, Math.PI * 2);
  ctx.fillStyle = team.skin;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 7.5);
  if (match.ball.owner === p) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
    ctx.stroke();
    // Name tag so screenshots show who is carrying the ball.
    ctx.font = 'bold 11px system-ui, sans-serif';
    const tagW = ctx.measureText(p.name).width + 14;
    rounded(ctx, p.x - tagW / 2, p.y - 40, tagW, 17, 8);
    ctx.fillStyle = 'rgba(11,28,48,0.88)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(p.name, p.x, p.y - 31);
  }
}

function drawBall(ctx, match) {
  const b = match.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 6, 8, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x, b.y, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#243447';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#243447';
  for (let i = 0; i < 5; i += 1) {
    const a = b.spin + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 3.6, b.y + Math.sin(a) * 3.6, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(b.x, b.y, 1.7, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, match) {
  ctx.fillStyle = '#0b1c30';
  ctx.fillRect(0, 0, VIEW.width, 58);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 58, VIEW.width, 3);
  drawCrest(ctx, TEAMS[0], 96, 29, 34);
  drawCrest(ctx, TEAMS[1], 864, 29, 34);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS[0].name, 124, 22);
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS[1].name, 836, 22);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8cf';
  ctx.textAlign = 'left';
  ctx.fillText('You · attacks right', 124, 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffc4a3';
  ctx.fillText(`CPU · ${LEVELS[match.level].label}`, 836, 42);
  // Centre score and clock.
  rounded(ctx, VIEW.width / 2 - 92, 7, 184, 46, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.fillStyle = '#0b1c30';
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score[0]} - ${match.score[1]}`, VIEW.width / 2, 24);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#b83e0d';
  const phaseLabel = match.phase === 'fulltime' ? 'FULL TIME' : displayClock(match);
  ctx.fillText(phaseLabel, VIEW.width / 2, 44);
}

function drawBottomStrip(ctx, match) {
  ctx.fillStyle = '#0b1c30';
  ctx.fillRect(0, 560, VIEW.width, 40);
  ctx.fillStyle = '#d7e6f5';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD move · Shift sprint · Space pass · hold K shoot · L tackle · P pause', 16, 580);
  const active = activePlayer(match);
  if (active && match.phase === 'play') {
    ctx.fillStyle = '#9fd8cf';
    ctx.fillText(`On the ball: ${match.ball.owner ? match.ball.owner.name : 'loose'}`, 560, 580);
    // Stamina bar for the controlled player.
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(800, 574, 140, 10);
    ctx.fillStyle = '#17b8a6';
    ctx.fillRect(800, 574, 140 * active.stamina, 10);
  }
  if (match.powerCharging) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(560, 568, 150, 8);
    ctx.fillStyle = match.power > 0.8 ? '#f26722' : '#ffd166';
    ctx.fillRect(560, 568, 150 * match.power, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('SHOT POWER', 560, 592);
  }
}

function drawBanner(ctx, match) {
  if (!match.banner || match.phase === 'play' || match.phase === 'title') return;
  const w = 560;
  const x = (VIEW.width - w) / 2;
  const y = 236;
  rounded(ctx, x, y, w, 104, 16);
  ctx.fillStyle = match.phase === 'goal' && match.scorers.length && match.scorers[match.scorers.length - 1].team === 0
    ? 'rgba(12,122,110,0.94)' : 'rgba(11,28,48,0.94)';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(match.banner, VIEW.width / 2, y + 38);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(match.bannerSub, VIEW.width / 2, y + 72);
}

function drawMessage(ctx, match) {
  if (match.messageTimer <= 0 || !match.message) return;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(match.message).width + 36;
  rounded(ctx, (VIEW.width - w) / 2, 92, w, 30, 15);
  ctx.fillStyle = 'rgba(11,28,48,0.85)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(match.message, VIEW.width / 2, 108);
}

function drawConfetti(ctx, match) {
  for (const c of match.confetti) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x, c.y, c.size, c.size * 0.6);
  }
}

export function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(7,20,36,0.72)';
  ctx.fillRect(0, 58, VIEW.width, VIEW.height - 58);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('A THREE-MINUTE CUP FINAL · 7 A SIDE · FIRST TO SETTLE IT TAKES THE CUP', VIEW.width / 2, 118);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('TIDEWATER CUP', VIEW.width / 2, 168);
  drawCrest(ctx, TEAMS[0], 300, 246, 74);
  drawCrest(ctx, TEAMS[1], 660, 246, 74);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(TEAMS[0].name, 300, 306);
  ctx.fillText(TEAMS[1].name, 660, 306);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8cf';
  ctx.fillText('You control the teal side', 300, 330);
  ctx.fillStyle = '#ffc4a3';
  ctx.fillText('The computer runs the embers', 660, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('VS', VIEW.width / 2, 248);
  // Kick-off button and difficulty choices; main.js hit-tests these rects.
  rounded(ctx, VIEW.width / 2 - 120, 356, 240, 52, 14);
  ctx.fillStyle = '#17b8a6';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText('KICK OFF', VIEW.width / 2, 383);
  const labels = ['amateur', 'pro', 'legend'];
  labels.forEach((key, i) => {
    const x = VIEW.width / 2 - 228 + i * 156;
    rounded(ctx, x, 424, 140, 36, 10);
    ctx.fillStyle = match.level === key ? '#ffd166' : 'rgba(255,255,255,0.16)';
    ctx.fill();
    ctx.fillStyle = match.level === key ? '#0b1c30' : '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(LEVELS[key].label.toUpperCase(), x + 70, 443);
  });
  ctx.fillStyle = '#d7e6f5';
  ctx.font = '14px system-ui, sans-serif';
  CONTROLS_TEXT.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 492 + i * 20));
}

export function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(7,20,36,0.78)';
  ctx.fillRect(0, 58, VIEW.width, VIEW.height - 58);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 132);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(resultText(match), VIEW.width / 2, 178);
  drawCrest(ctx, TEAMS[0], 330, 262, 64);
  drawCrest(ctx, TEAMS[1], 630, 262, 64);
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(`${match.score[0]} - ${match.score[1]}`, VIEW.width / 2, 266);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#d7e6f5';
  const lines = match.scorers.length
    ? match.scorers.map((s) => `${s.name} (${TEAMS[s.team].short}) ${s.minute}'`)
    : ['No goals. The keepers take the applause.'];
  lines.slice(0, 6).forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 330 + i * 24));
  rounded(ctx, VIEW.width / 2 - 120, 492, 240, 48, 14);
  ctx.fillStyle = '#17b8a6';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('PLAY AGAIN (R)', VIEW.width / 2, 517);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(7,20,36,0.66)';
  ctx.fillRect(0, 58, VIEW.width, VIEW.height - 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', VIEW.width / 2, 290);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#d7e6f5';
  ctx.fillText('Press P to carry on', VIEW.width / 2, 332);
}

export function draw(ctx, match) {
  drawPitch(ctx);
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, match, p);
  drawBall(ctx, match);
  drawConfetti(ctx, match);
  drawScoreboard(ctx, match);
  drawBottomStrip(ctx, match);
  drawMessage(ctx, match);
  if (match.phase === 'title') drawTitle(ctx, match);
  else if (match.phase === 'fulltime') drawFullTime(ctx, match);
  else if (match.phase === 'paused') drawPaused(ctx);
  else drawBanner(ctx, match);
}
