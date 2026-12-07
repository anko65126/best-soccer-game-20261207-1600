// Tidewater Cup: a small top-down soccer match, Harbor City against Ember Rovers.
// Shared numbers for the pitch, the two squads and the match clock.

export const VIEW = { width: 960, height: 600 };

// The playing surface inside the canvas. The scoreboard bar sits above it and
// a thin control strip below it, so the grass starts lower than the canvas top.
export const PITCH = {
  left: 44,
  right: 916,
  top: 78,
  bottom: 552,
};

PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.midX = (PITCH.left + PITCH.right) / 2;
PITCH.midY = (PITCH.top + PITCH.bottom) / 2;

// Goal mouths are centred on each short side of the pitch.
export const GOAL = {
  mouthHalf: 52,
  depth: 18,
  postRadius: 4,
};

// One match runs three real minutes; the scoreboard clock stretches that to
// ninety match minutes so a goal at half time reads 45:00, not 01:30.
export const MATCH = {
  seconds: 180,
  displayMinutes: 90,
  kickoffPause: 1.6,
  goalPause: 2.4,
};

export const BALL = {
  radius: 8,
  friction: 0.55, // velocity kept per second while rolling free
  dribbleLead: 16, // how far ahead of its owner the ball rides
  passSpeed: 430,
  shotBase: 520,
  shotCharge: 460, // extra speed at a full power bar
  trapRadius: 15,
};

export const RUNNER = {
  radius: 13,
  walkSpeed: 168,
  sprintSpeed: 252,
  cpuSpeed: 158,
  keeperSpeed: 232,
  tackleReach: 26,
  tackleCooldown: 0.9,
};

// Formation spots are fractions of the pitch from the team's own goal line
// toward the halfway line: x grows toward the opponent, y is across the pitch.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50 },
  { role: 'DF', x: 0.20, y: 0.30 },
  { role: 'DF', x: 0.20, y: 0.70 },
  { role: 'MF', x: 0.36, y: 0.22 },
  { role: 'MF', x: 0.36, y: 0.78 },
  { role: 'FW', x: 0.47, y: 0.38 },
  { role: 'FW', x: 0.47, y: 0.62 },
];

export const TEAMS = [
  {
    id: 'harbor',
    name: 'Harbor City',
    short: 'HAR',
    shirt: '#17b8a6',
    shirtDark: '#0c7a6e',
    shorts: '#0b3556',
    skin: '#f2c79b',
    attackDir: 1, // Harbor City attacks the right-hand goal
    players: [
      { name: 'Renji', number: 1 },
      { name: 'Mori', number: 2 },
      { name: 'Sable', number: 4 },
      { name: 'Juno', number: 6 },
      { name: 'Kite', number: 8 },
      { name: 'Alba', number: 9 },
      { name: 'Theo', number: 11 },
    ],
  },
  {
    id: 'ember',
    name: 'Ember Rovers',
    short: 'EMB',
    shirt: '#f26722',
    shirtDark: '#b83e0d',
    shorts: '#2b1a12',
    skin: '#e8b088',
    attackDir: -1, // Ember Rovers attack the left-hand goal
    players: [
      { name: 'Bram', number: 1 },
      { name: 'Odo', number: 3 },
      { name: 'Vex', number: 5 },
      { name: 'Rook', number: 7 },
      { name: 'Sera', number: 10 },
      { name: 'Milo', number: 9 },
      { name: 'Ash', number: 11 },
    ],
  },
];

// Difficulty scales how fast and how keen the Ember Rovers are.
export const LEVELS = {
  amateur: { label: 'Amateur', cpuSpeed: 0.82, press: 0.55, shotAim: 46 },
  pro: { label: 'Pro', cpuSpeed: 1.0, press: 0.8, shotAim: 26 },
  legend: { label: 'Legend', cpuSpeed: 1.08, press: 0.95, shotAim: 16 },
};

export const CONTROLS_TEXT = [
  'Move: WASD or arrow keys    Sprint: Shift',
  'Pass: Space or J    Shoot: hold K, release to strike',
  'Tackle: L    Mouse: click the pitch to run there, hold to aim a shot',
  'Pause: P    Restart after full time: R',
];
