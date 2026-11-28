// Every tuning number and colour of Pardon Dash in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule depends on the
// screen size. Distances are in metres of story: the Wild Woods gate stands at GOAL_METRES.

export const FIELD = { width: 1280, height: 720, groundY: 622 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** World pixels scrolled per story metre. */
export const PIXELS_PER_METRE = 46;

/** The run's length: cross the gate at this distance to win the pardon. */
export const GOAL_METRES = 900;

export const TURKEY = {
  x: 356, // the turkey's fixed screen x; the world scrolls past it
  width: 96,
  standHeight: 96,
  duckHeight: 56,
  gravity: 2500,
  jumpVelocity: 1010,
  doubleJumpVelocity: 880,
  fastFallVelocity: 1500,
  invulnerableSeconds: 1.4,
};

export const RUN = {
  startSpeed: 335, // world scroll speed, px/s, at the farm gate
  maxSpeed: 640, // and at the kitchen yard door
  mudSpeedScale: 0.52, // wading through mud nearly halves it
  stumbleSeconds: 0.55, // a hit leaves the turkey reeling this long
  stumbleSpeedScale: 0.45,
};

export const FARMER = {
  startGap: 58, // of 100: how far behind Farmer Silas runs
  maxGap: 78, // clean running never opens more than this
  cleanGainPerSecond: 1.15, // gap regained while running clean
  hitLoss: 24, // gap lost the moment the turkey crashes
  mudLossPerSecond: 13, // gap lost while wading in mud
  stumbleLossPerSecond: 9, // gap lost while reeling from a hit
  lungeGap: 26, // at or under this he lunges with the net
};

export const LIVES = 3;

/** The three stages of the run, by distance: name, and where each one starts. */
export const STAGES = [
  { name: 'The Farmyard', from: 0 },
  { name: 'The Pumpkin Patch', from: 300 },
  { name: 'The Kitchen Yard', from: 640 },
];

export const SCORES = {
  corn: 10,
  goldenCorn: 50,
  closeCall: 5, // clearing an obstacle by a whisker
  metre: 1, // per metre of ground covered
};

export const SPAWN = {
  firstDelay: 1.15, // seconds of clear road at the start
  baseInterval: 1.32, // seconds between obstacle groups at the start
  minInterval: 0.78, // and at full difficulty
  cornChance: 0.62, // chance a gap also carries a corn trail
};

export const POOL = { obstacles: 40, treats: 60, particles: 260 };

export const PALETTE = {
  ink: '#2b1a12',
  paper: '#fff6e6',
  cream: '#ffe9c4',
  farmerRed: '#b3402a',
  farmerDenim: '#3c5a7d',
  farmerSkin: '#e8b08a',
  strawHat: '#e8c35a',
  turkeyBody: '#8a5a33',
  turkeyWing: '#6f4525',
  turkeyHead: '#d8dee6',
  turkeyBeak: '#f2a33c',
  wattle: '#d8402f',
  tailFan: ['#a0522d', '#d2691e', '#e8a33c', '#8a3b2e', '#c96a2c'],
  corn: '#f6c93e',
  cornHusk: '#7da453',
  goldenCorn: '#ffd94d',
  fence: '#9a6b42',
  hay: '#e3b959',
  ovenBody: '#4a4a55',
  ovenGlow: '#ff7a26',
  knifeBlade: '#cfd6de',
  knifeHandle: '#7a4a26',
  mud: '#5d4230',
  gateWood: '#7c4f2c',
  heart: '#e0402f',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'pardon-dash.best';
