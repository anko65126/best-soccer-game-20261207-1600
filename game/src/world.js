// Match state and simulation for Tidewater Cup: players, ball, AI and rules.

import { PITCH, GOAL, MATCH, BALL, RUNNER, FORMATION, TEAMS, LEVELS } from './config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function homeSpot(team, index) {
  const f = FORMATION[index];
  const x = team.attackDir === 1
    ? PITCH.left + f.x * PITCH.width
    : PITCH.right - f.x * PITCH.width;
  return { x, y: PITCH.top + f.y * PITCH.height };
}

function makePlayer(team, teamIndex, index) {
  const spot = homeSpot(team, index);
  return {
    team: teamIndex,
    index,
    role: FORMATION[index].role,
    name: team.players[index].name,
    number: team.players[index].number,
    x: spot.x,
    y: spot.y,
    vx: 0,
    vy: 0,
    facing: team.attackDir,
    stamina: 1,
    tackleTimer: 0,
    diveTimer: 0,
  };
}

export function createMatch(levelName = 'pro') {
  const players = [];
  TEAMS.forEach((team, ti) => {
    team.players.forEach((_, pi) => players.push(makePlayer(team, ti, pi)));
  });
  const match = {
    phase: 'title', // title | kickoff | play | goal | fulltime | paused
    level: LEVELS[levelName] ? levelName : 'pro',
    players,
    ball: { x: PITCH.midX, y: PITCH.midY, vx: 0, vy: 0, owner: null, lastTouch: 0, spin: 0 },
    score: [0, 0],
    clock: 0,
    phaseTimer: 0,
    kickoffTeam: 0,
    scorers: [],
    banner: '',
    bannerSub: '',
    power: 0,
    powerCharging: false,
    runTarget: null,
    confetti: [],
    message: '',
    messageTimer: 0,
    rngState: 1234567,
  };
  resetKickoff(match, 0, true);
  match.phase = 'title';
  return match;
}

export function rand(match) {
  match.rngState = (match.rngState * 1103515245 + 12345) % 2147483648;
  return match.rngState / 2147483648;
}

export function teamPlayers(match, teamIndex) {
  return match.players.filter((p) => p.team === teamIndex);
}

export function activePlayer(match) {
  const owner = match.ball.owner;
  if (owner && owner.team === 0) return owner;
  let best = null;
  let bestDist = Infinity;
  for (const p of teamPlayers(match, 0)) {
    if (p.role === 'GK') continue;
    const d = dist(p, match.ball);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best;
}

export function resetKickoff(match, teamIndex, silent = false) {
  for (const p of match.players) {
    const spot = homeSpot(TEAMS[p.team], p.index);
    p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0;
    p.facing = TEAMS[p.team].attackDir;
    p.tackleTimer = 0;
  }
  // The kickoff team's centre forward steps to the ball.
  const taker = teamPlayers(match, teamIndex)[5];
  taker.x = PITCH.midX - TEAMS[teamIndex].attackDir * 14;
  taker.y = PITCH.midY;
  match.ball.x = PITCH.midX;
  match.ball.y = PITCH.midY;
  match.ball.vx = 0; match.ball.vy = 0;
  match.ball.owner = taker;
  match.ball.lastTouch = teamIndex;
  match.kickoffTeam = teamIndex;
  match.power = 0;
  match.powerCharging = false;
  match.runTarget = null;
  if (!silent) {
    match.phase = 'kickoff';
    match.phaseTimer = MATCH.kickoffPause;
    match.banner = 'KICK OFF';
    match.bannerSub = `${TEAMS[teamIndex].name} to restart`;
  }
}

export function startMatch(match) {
  match.score = [0, 0];
  match.clock = 0;
  match.scorers = [];
  match.confetti = [];
  resetKickoff(match, 0);
}

function goalMouthY() {
  return { top: PITCH.midY - GOAL.mouthHalf, bottom: PITCH.midY + GOAL.mouthHalf };
}

function registerGoal(match, scoringTeam) {
  match.score[scoringTeam] += 1;
  const scorer = match.ball.lastShooter;
  const minute = Math.max(1, Math.round((match.clock / MATCH.seconds) * MATCH.displayMinutes));
  const scorerName = scorer ? scorer.name : TEAMS[scoringTeam].players[5].name;
  match.scorers.push({ team: scoringTeam, name: scorerName, minute });
  match.phase = 'goal';
  match.phaseTimer = MATCH.goalPause;
  match.banner = scoringTeam === 0 ? 'GOAL! Harbor City score' : 'Goal for Ember Rovers';
  match.bannerSub = `${scorerName} ${minute}'  ·  ${match.score[0]} - ${match.score[1]}`;
  match.ball.owner = null;
  match.ball.vx *= 0.25;
  match.ball.vy *= 0.25;
  spawnConfetti(match, scoringTeam);
  return 'goal';
}

function spawnConfetti(match, teamIndex) {
  const colors = teamIndex === 0 ? ['#17b8a6', '#ffffff', '#ffd166'] : ['#f26722', '#ffffff', '#ffe8d6'];
  for (let i = 0; i < 90; i += 1) {
    match.confetti.push({
      x: match.ball.x + (rand(match) - 0.5) * 160,
      y: match.ball.y - 30 - rand(match) * 120,
      vx: (rand(match) - 0.5) * 60,
      vy: 40 + rand(match) * 90,
      size: 3 + rand(match) * 4,
      color: colors[i % colors.length],
      life: 2.2 + rand(match),
    });
  }
}

function placeBallForRestart(match, kind, teamIndex) {
  // Throw-ins, corners and goal kicks all hand the ball to a named player so
  // play keeps flowing without a set-piece menu.
  const squad = teamPlayers(match, teamIndex);
  let taker = squad[3];
  if (kind === 'goalkick') taker = squad[0];
  if (kind === 'corner') taker = squad[6];
  if (kind === 'throwin') {
    let best = Infinity;
    for (const p of squad) {
      if (p.role === 'GK') continue;
      const d = dist(p, match.ball);
      if (d < best) { best = d; taker = p; }
    }
    taker.x = clamp(match.ball.x, PITCH.left + 12, PITCH.right - 12);
    taker.y = match.ball.y < PITCH.midY ? PITCH.top + 12 : PITCH.bottom - 12;
  }
  if (kind === 'corner') {
    const dir = TEAMS[teamIndex].attackDir;
    taker.x = dir === 1 ? PITCH.right - 14 : PITCH.left + 14;
    taker.y = match.ball.y < PITCH.midY ? PITCH.top + 14 : PITCH.bottom - 14;
  }
  if (kind === 'goalkick') {
    taker.x = homeSpot(TEAMS[teamIndex], 0).x;
    taker.y = PITCH.midY;
  }
  match.ball.x = taker.x + TEAMS[teamIndex].attackDir * 14;
  match.ball.y = taker.y;
  match.ball.vx = 0; match.ball.vy = 0;
  match.ball.owner = taker;
  match.ball.lastTouch = teamIndex;
  match.message = kind === 'goalkick' ? 'Goal kick' : kind === 'corner' ? 'Corner kick' : 'Throw-in';
  match.messageTimer = 1.2;
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { p.vx = 0; p.vy = 0; return; }
  const step = Math.min(d, speed * dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
  if (Math.abs(dx) > 4) p.facing = dx > 0 ? 1 : -1;
}

function shapeSpot(match, p) {
  // Formation spots slide toward the ball so the whole team keeps its shape.
  const home = homeSpot(TEAMS[p.team], p.index);
  const pullX = (match.ball.x - PITCH.midX) * 0.22;
  const pullY = (match.ball.y - PITCH.midY) * 0.18;
  return {
    x: clamp(home.x + pullX, PITCH.left + 10, PITCH.right - 10),
    y: clamp(home.y + pullY, PITCH.top + 10, PITCH.bottom - 10),
  };
}

function keeperUpdate(match, p, dt) {
  const goalX = p.team === 0 ? PITCH.left + 16 : PITCH.right - 16;
  const mouth = goalMouthY();
  const ballNear = Math.abs(match.ball.x - goalX) < 240;
  // Anticipate where a loose ball crosses the keeper's line: project its
  // flight to the goal plane instead of guessing from its current height.
  let predictedY = match.ball.y;
  if (!match.ball.owner && Math.abs(match.ball.vx) > 30) {
    const secondsToLine = (goalX - match.ball.x) / match.ball.vx;
    if (secondsToLine > 0 && secondsToLine < 1.2) predictedY = match.ball.y + match.ball.vy * secondsToLine;
  }
  const targetY = ballNear
    ? clamp(predictedY, mouth.top + 8, mouth.bottom - 8)
    : PITCH.midY + (match.ball.y - PITCH.midY) * 0.35;
  const speed = p.diveTimer > 0 ? RUNNER.keeperSpeed * 2.0 : RUNNER.keeperSpeed;
  moveToward(p, goalX, targetY, speed, dt);
  if (p.diveTimer > 0) p.diveTimer -= dt;
  // A keeper who reaches a loose ball close to goal gathers it.
  if (!match.ball.owner && dist(p, match.ball) < BALL.trapRadius + 4 && Math.abs(match.ball.vx) < 260) {
    match.ball.owner = p;
    match.ball.lastTouch = p.team;
    match.ball.vx = 0; match.ball.vy = 0;
    p.holdTimer = 0;
  }
  // A keeper holding the ball rolls it out to a teammate instead of keeping
  // it forever: quickly for the computer, after a grace period for the human.
  if (match.ball.owner === p) {
    p.holdTimer = (p.holdTimer || 0) + dt;
    const patience = p.team === 1 ? 1.2 : 3.0;
    if (p.holdTimer > patience) {
      p.holdTimer = 0;
      passBall(match, p, TEAMS[p.team].attackDir, (rand(match) - 0.5) * 0.6);
    }
  }
}

function passBall(match, from, aimX, aimY) {
  const mates = teamPlayers(match, from.team).filter((p) => p !== from && p.role !== 'GK');
  let target = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - from.x;
    const dy = m.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    const dot = (dx / d) * aimX + (dy / d) * aimY;
    const score = dot * 2 - d / 420 + (m.role === 'FW' ? 0.15 : 0);
    if (score > bestScore) { bestScore = score; target = m; }
  }
  if (!target) return;
  const lead = 0.35;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const dx = tx - match.ball.x;
  const dy = ty - match.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  match.ball.vx = (dx / d) * BALL.passSpeed;
  match.ball.vy = (dy / d) * BALL.passSpeed;
  match.ball.owner = null;
  match.ball.intended = target;
  match.ball.lastTouch = from.team;
  match.ball.lastShooter = null;
}

function shootBall(match, from, power, aimOffsetY) {
  const dir = TEAMS[from.team].attackDir;
  const goalX = dir === 1 ? PITCH.right : PITCH.left;
  // The aim point is not clamped to the goal mouth: a poorly aimed shot can
  // miss wide or strike a post, which is what makes placement matter.
  const targetY = PITCH.midY + aimOffsetY;
  const dx = goalX - match.ball.x;
  const dy = targetY - match.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = BALL.shotBase + power * BALL.shotCharge;
  match.ball.vx = (dx / d) * speed;
  match.ball.vy = (dy / d) * speed;
  match.ball.owner = null;
  match.ball.intended = null;
  match.ball.lastTouch = from.team;
  match.ball.lastShooter = from;
  // The defending keeper reads the shot and starts a dive.
  const keeper = teamPlayers(match, 1 - from.team)[0];
  keeper.diveTimer = 0.45;
}

function tryTackle(match, p) {
  if (p.tackleTimer > 0) return false;
  const owner = match.ball.owner;
  if (!owner || owner.team === p.team) return false;
  // Only a tackle actually lunged at the carrier costs the cooldown; calling
  // from just out of reach must not waste the attempt.
  if (dist(p, owner) > RUNNER.tackleReach + 4) return false;
  p.tackleTimer = RUNNER.tackleCooldown;
  if (dist(p, owner) <= RUNNER.tackleReach) {
    match.ball.owner = p;
    match.ball.lastTouch = p.team;
    match.ball.lastShooter = null;
    owner.vx *= 0.3; owner.vy *= 0.3;
    return true;
  }
  return false;
}

function cpuCarrier(match, p, dt) {
  const level = LEVELS[match.level];
  const dir = TEAMS[p.team].attackDir;
  const goalX = dir === 1 ? PITCH.right : PITCH.left;
  const distToGoal = Math.abs(goalX - p.x);
  const pressured = teamPlayers(match, 0).some((o) => dist(o, p) < 46);
  // A carrier who has just trapped the ball settles it before shooting, so
  // rebounds do not turn into instant point-blank shots every time.
  if (p.settleTimer > 0) p.settleTimer -= dt;
  const settled = !p.settleTimer || p.settleTimer <= 0;
  if (distToGoal < 175 && settled && (rand(match) < 0.004 || distToGoal < 95)) {
    const aim = (rand(match) - 0.5) * 2 * level.shotAim * 1.6;
    shootBall(match, p, 0.35 + rand(match) * 0.3, aim);
    return 'shot';
  }
  if (pressured && rand(match) < 0.015) {
    passBall(match, p, dir, (rand(match) - 0.5) * 0.8);
    return 'pass';
  }
  const weave = Math.sin(match.clock * 2.1 + p.index * 1.7) * 46;
  const carrierSpeed = RUNNER.cpuSpeed * level.cpuSpeed * (pressured ? 0.66 : 0.82);
  moveToward(p, goalX, clamp(p.y + weave * dt * 3, PITCH.top + 30, PITCH.bottom - 30),
    carrierSpeed, dt);
  return null;
}

function cpuTeamUpdate(match, dt) {
  const level = LEVELS[match.level];
  const squad = teamPlayers(match, 1);
  const owner = match.ball.owner;
  for (const p of squad) {
    if (p.tackleTimer > 0) p.tackleTimer -= dt;
    if (p.role === 'GK') { keeperUpdate(match, p, dt); continue; }
    if (owner === p) { cpuCarrier(match, p, dt); continue; }
    const spot = shapeSpot(match, p);
    let tx = spot.x;
    let ty = spot.y;
    let speed = RUNNER.cpuSpeed * level.cpuSpeed;
    const iAmNearest = squad
      .filter((q) => q.role !== 'GK')
      .every((q) => q === p || dist(q, match.ball) >= dist(p, match.ball));
    if (owner && owner.team === 0 && iAmNearest && rand(match) < level.press) {
      tx = owner.x; ty = owner.y; speed *= 1.02;
      // The computer's presser must get closer than the human to win the
      // ball, so a sprint or an early pass beats the press. During the
      // kickoff grace it shadows without tackling.
      if (!(match.graceTimer > 0) && dist(p, owner) < 22) tryTackle(match, p);
    } else if (!owner && iAmNearest) {
      tx = match.ball.x; ty = match.ball.y;
    } else if (owner && owner.team === 1) {
      tx += TEAMS[1].attackDir * 34;
    }
    moveToward(p, tx, ty, speed, dt);
  }
}

function harborSupportUpdate(match, dt, controlled) {
  const squad = teamPlayers(match, 0);
  const owner = match.ball.owner;
  for (const p of squad) {
    if (p.tackleTimer > 0) p.tackleTimer -= dt;
    if (p.role === 'GK') { keeperUpdate(match, p, dt); continue; }
    if (p === controlled) continue;
    const spot = shapeSpot(match, p);
    let tx = spot.x;
    let ty = spot.y;
    if (!owner) {
      const iAmNearest = squad
        .filter((q) => q.role !== 'GK' && q !== controlled)
        .every((q) => q === p || dist(q, match.ball) >= dist(p, match.ball));
      if (iAmNearest) { tx = match.ball.x; ty = match.ball.y; }
    } else if (owner.team === 0 && owner !== p) {
      tx += 40; // offer a forward passing lane
    } else if (owner.team === 1) {
      // The nearest Harbor outfielder who is not under human control closes
      // the carrier down, so the computer cannot stroll through midfield.
      const iAmNearest = squad
        .filter((q) => q.role !== 'GK' && q !== controlled)
        .every((q) => q === p || dist(q, owner) >= dist(p, owner));
      if (iAmNearest) {
        tx = owner.x; ty = owner.y;
        if (dist(p, owner) < RUNNER.tackleReach + 4) tryTackle(match, p);
      } else if (p.role === 'DF') {
        // Defenders who are not pressing drop goal-side of the ball instead
        // of watching from their formation spot, and lunge if it comes close.
        tx = clamp(match.ball.x - 78, PITCH.left + 26, PITCH.right - 26);
        ty = clamp(match.ball.y * 0.75 + spot.y * 0.25, PITCH.top + 16, PITCH.bottom - 16);
        if (dist(p, owner) < RUNNER.tackleReach + 4) tryTackle(match, p);
      }
    }
    const supportSpeed = owner && owner.team === 1 ? RUNNER.walkSpeed : RUNNER.cpuSpeed * 0.94;
    moveToward(p, tx, ty, supportSpeed, dt);
  }
}

function ballUpdate(match, dt) {
  const ball = match.ball;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.facing * BALL.dribbleLead;
    ball.y = o.y + 4;
    ball.vx = o.vx; ball.vy = o.vy;
    ball.spin += dt * 6;
    return null;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const keep = Math.pow(BALL.friction, dt);
  ball.vx *= keep;
  ball.vy *= keep;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.04;

  const mouth = goalMouthY();
  // Posts bounce the ball back into play.
  for (const gx of [PITCH.left, PITCH.right]) {
    for (const gy of [mouth.top, mouth.bottom]) {
      if (Math.hypot(ball.x - gx, ball.y - gy) < GOAL.postRadius + BALL.radius) {
        ball.vx = -ball.vx * 0.72;
        ball.x += ball.vx * dt * 2;
        match.message = 'Off the post!';
        match.messageTimer = 1.2;
      }
    }
  }
  if (ball.x >= PITCH.right && ball.y > mouth.top && ball.y < mouth.bottom) return registerGoal(match, 0);
  if (ball.x <= PITCH.left && ball.y > mouth.top && ball.y < mouth.bottom) return registerGoal(match, 1);
  if (ball.y < PITCH.top - 6 || ball.y > PITCH.bottom + 6) {
    placeBallForRestart(match, 'throwin', 1 - ball.lastTouch);
    return 'restart';
  }
  if (ball.x > PITCH.right + 6 || ball.x < PITCH.left - 6) {
    const attackingTeam = ball.x > PITCH.right ? 0 : 1;
    if (ball.lastTouch === attackingTeam) placeBallForRestart(match, 'goalkick', 1 - attackingTeam);
    else placeBallForRestart(match, 'corner', attackingTeam);
    return 'restart';
  }
  // A keeper at full stretch reaches further than an outfielder's trap, so
  // a shot has to beat the dive, not slip past a single frame step.
  for (const p of match.players) {
    if (p.role !== 'GK') continue;
    const towardGoal = p.team === 0 ? ball.vx < -80 : ball.vx > 80;
    if (towardGoal && ball.lastShooter && ball.lastShooter.team !== p.team && dist(p, ball) < 30) {
      ball.lastTouch = p.team;
      ball.lastShooter = null;
      match.message = 'Saved!';
      match.messageTimer = 1.2;
      // Half the time the keeper holds the shot instead of spilling it back
      // to the nearest forward for another attempt.
      if (rand(match) < 0.5) {
        ball.owner = p;
        ball.vx = 0; ball.vy = 0;
        p.holdTimer = 0;
      } else {
        ball.vx = -ball.vx * 0.38;
        ball.vy = (ball.y < p.y ? -1 : 1) * (120 + rand(match) * 110);
      }
      return 'save';
    }
  }
  // Defenders throw themselves in the way: a shot that runs into an
  // outfielder is blocked loose instead of reaching the keeper.
  if (ball.lastShooter && Math.hypot(ball.vx, ball.vy) > 300) {
    for (const p of match.players) {
      if (p.role === 'GK' || p.team === ball.lastShooter.team) continue;
      if (dist(p, ball) < 16) {
        ball.vx = -ball.vx * 0.3;
        ball.vy = (ball.y < p.y ? -1 : 1) * (80 + rand(match) * 100);
        ball.lastTouch = p.team;
        ball.lastShooter = null;
        match.message = 'Blocked!';
        match.messageTimer = 1.0;
        return 'block';
      }
    }
  }
  // A loose ball is trapped by the first player who reaches it, keepers
  // included; a hard shot can still beat a keeper's hands. A pass in flight
  // is harder to steal: an opponent must step right into its path, while
  // the intended receiver gathers it at the normal reach.
  for (const p of match.players) {
    const reach = ball.intended && p !== ball.intended && p.team !== ball.intended.team
      ? 10
      : BALL.trapRadius;
    if (dist(p, ball) < reach) {
      const speed = Math.hypot(ball.vx, ball.vy);
      if (p.role === 'GK' && speed > 430 && ball.lastShooter && ball.lastShooter.team !== p.team) {
        ball.vx = -ball.vx * 0.35;
        ball.vy += (rand(match) - 0.5) * 160;
        ball.lastTouch = p.team;
        match.message = 'Saved!';
        match.messageTimer = 1.2;
        return 'save';
      }
      ball.owner = p;
      ball.lastTouch = p.team;
      ball.intended = null;
      if (p.team === 1) p.settleTimer = 0.4;
      return 'trap';
    }
  }
  return null;
}

export function updateMatch(match, input, dt) {
  const events = [];
  if (match.messageTimer > 0) match.messageTimer -= dt;
  for (const c of match.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.life -= dt;
  }
  match.confetti = match.confetti.filter((c) => c.life > 0);

  if (match.phase === 'kickoff' || match.phase === 'goal') {
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) {
      if (match.phase === 'goal') {
        if (match.clock >= MATCH.seconds) {
          match.phase = 'fulltime';
          events.push('fulltime');
        } else {
          resetKickoff(match, 1 - (match.scorers[match.scorers.length - 1]?.team ?? 0));
        }
      } else {
        match.phase = 'play';
        match.banner = '';
        // A short grace after kickoff lets the restart breathe instead of
        // turning into an instant press and a counter-goal.
        match.graceTimer = 2.0;
      }
    }
    return events;
  }
  if (match.phase !== 'play') return events;

  if (match.graceTimer > 0) match.graceTimer -= dt;
  match.clock += dt;
  if (match.clock >= MATCH.seconds) {
    match.clock = MATCH.seconds;
    match.phase = 'fulltime';
    events.push('fulltime');
    return events;
  }

  const controlled = activePlayer(match);
  const owner = match.ball.owner;

  // Human control of the highlighted Harbor City player.
  if (controlled) {
    let mx = input.moveX;
    let my = input.moveY;
    if (mx === 0 && my === 0 && match.runTarget) {
      const dx = match.runTarget.x - controlled.x;
      const dy = match.runTarget.y - controlled.y;
      if (Math.hypot(dx, dy) < 8) match.runTarget = null;
      else { mx = dx; my = dy; }
    }
    const len = Math.hypot(mx, my);
    const sprinting = input.sprint && controlled.stamina > 0.05 && len > 0;
    if (sprinting) controlled.stamina = Math.max(0, controlled.stamina - dt * 0.35);
    else controlled.stamina = Math.min(1, controlled.stamina + dt * 0.16);
    const speed = sprinting ? RUNNER.sprintSpeed : RUNNER.walkSpeed;
    if (len > 0) moveToward(controlled, controlled.x + mx, controlled.y + my, speed, dt);
    else { controlled.vx = 0; controlled.vy = 0; }
    controlled.x = clamp(controlled.x, PITCH.left + 8, PITCH.right - 8);
    controlled.y = clamp(controlled.y, PITCH.top + 8, PITCH.bottom - 8);
  }

  if (owner && owner.team === 0) {
    if (input.passPressed) {
      const aimX = input.aimX !== 0 || input.aimY !== 0 ? input.aimX : owner.facing;
      const aimY = input.aimY;
      const l = Math.hypot(aimX, aimY) || 1;
      passBall(match, owner, aimX / l, aimY / l);
      events.push('pass');
    }
    if (input.shootHeld) {
      match.powerCharging = true;
      match.power = Math.min(1, match.power + dt * 1.6);
    } else if (match.powerCharging) {
      const aimOffset = input.mouseAimY !== null
        ? (input.mouseAimY - PITCH.midY) * 0.5
        : input.moveY * 40;
      shootBall(match, owner, 0.25 + match.power * 0.75, clamp(aimOffset, -44, 44));
      match.power = 0;
      match.powerCharging = false;
      events.push('shot');
    }
  } else {
    match.power = 0;
    match.powerCharging = false;
    if (controlled && input.tacklePressed && tryTackle(match, controlled)) events.push('tackle');
  }

  harborSupportUpdate(match, dt, controlled);
  cpuTeamUpdate(match, dt);
  const ballEvent = ballUpdate(match, dt);
  if (ballEvent) events.push(ballEvent);
  return events;
}

export function displayClock(match) {
  const total = (match.clock / MATCH.seconds) * MATCH.displayMinutes * 60;
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function resultText(match) {
  const [a, b] = match.score;
  if (a > b) return 'Harbor City win the Tidewater Cup';
  if (b > a) return 'Ember Rovers take the Tidewater Cup';
  return 'Honours even at the Tidewater Cup';
}
