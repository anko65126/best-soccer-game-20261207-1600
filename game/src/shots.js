// Deterministic screenshot scenes, picked with ?shot=title|play|goal|end.
// Each scene freezes a real match state so the screenshots show the game itself.

import { PITCH } from './config.js';
import { teamPlayers } from './world.js';

function place(match, team, index, x, y, facing = 1) {
  const p = teamPlayers(match, team)[index];
  p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.facing = facing;
  return p;
}

function attackingShape(match) {
  // Harbor City pushing right with the ball on the edge of the Ember box.
  place(match, 0, 0, PITCH.left + 26, PITCH.midY, 1);
  place(match, 0, 1, 300, 210, 1);
  place(match, 0, 2, 310, 430, 1);
  place(match, 0, 3, 470, 190, 1);
  place(match, 0, 4, 500, 420, 1);
  const alba = place(match, 0, 5, 712, 298, 1);
  place(match, 0, 6, 688, 386, 1);
  place(match, 1, 0, PITCH.right - 18, 322, -1);
  place(match, 1, 1, 764, 248, -1);
  place(match, 1, 2, 752, 402, -1);
  place(match, 1, 3, 596, 230, -1);
  place(match, 1, 4, 620, 392, -1);
  place(match, 1, 5, 452, 300, -1);
  place(match, 1, 6, 430, 372, -1);
  match.ball.owner = alba;
  match.ball.x = alba.x + 16;
  match.ball.y = alba.y + 4;
  match.ball.vx = 0; match.ball.vy = 0;
  match.ball.lastTouch = 0;
  match.ball.lastShooter = null;
}

function scorerList(match) {
  match.scorers = [
    { team: 0, name: 'Alba', minute: 23 },
    { team: 1, name: 'Milo', minute: 41 },
    { team: 0, name: 'Theo', minute: 57 },
    { team: 0, name: 'Alba', minute: 78 },
  ];
}

function sprinkleConfetti(match) {
  const colors = ['#17b8a6', '#ffffff', '#ffd166'];
  let seed = 987654;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 80; i += 1) {
    match.confetti.push({
      x: 780 + next() * 170,
      y: 190 + next() * 220,
      vx: 0,
      vy: 0,
      size: 3 + next() * 4,
      color: colors[i % colors.length],
      life: 5,
    });
  }
}

export function applyShotScene(match, shotName) {
  if (shotName === 'title') {
    match.phase = 'title';
    match.score = [0, 0];
    match.clock = 0;
    return true;
  }
  if (shotName === 'play') {
    attackingShape(match);
    match.score = [2, 1];
    match.clock = 126; // 63:00 on the scoreboard
    match.phase = 'play';
    match.banner = '';
    match.scorers = [
      { team: 0, name: 'Alba', minute: 23 },
      { team: 1, name: 'Milo', minute: 41 },
      { team: 0, name: 'Theo', minute: 57 },
    ];
    return true;
  }
  if (shotName === 'goal') {
    attackingShape(match);
    scorerList(match);
    match.score = [3, 1];
    match.clock = 156; // 78:00
    match.ball.owner = null;
    match.ball.x = PITCH.right + 8;
    match.ball.y = PITCH.midY + 8;
    match.ball.vx = 0; match.ball.vy = 0;
    match.ball.lastShooter = teamPlayers(match, 0)[5];
    match.phase = 'goal';
    match.phaseTimer = 99;
    match.banner = 'GOAL! Harbor City score';
    match.bannerSub = "Alba 78'  ·  3 - 1";
    sprinkleConfetti(match);
    return true;
  }
  if (shotName === 'end') {
    attackingShape(match);
    scorerList(match);
    match.score = [3, 1];
    match.clock = 180;
    match.phase = 'fulltime';
    return true;
  }
  return false;
}
