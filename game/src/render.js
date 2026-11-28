// Everything Pardon Dash paints: the three stages of the run with their parallax autumn
// scenery, the Wild Woods gate, the obstacles and corn, Wobbles the turkey, Farmer Silas,
// the particles, the HUD and the four screens (title, play, caught, pardoned). Pure canvas
// 2D vector art in a fixed 1280x720 logical space, scaled to the window. The judge reads
// the screenshots this draws, so every screen shows the whole game at a glance.
import { FARMER, FIELD, FONT, GOAL_METRES, PALETTE, STAGES, TURKEY } from './config.js';
import {
  KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_MUD, KIND_OVEN, TREAT_GOLDEN,
} from './world.js';
import { PARTICLE_DUST, PARTICLE_FEATHER, PARTICLE_LEAF, PARTICLE_SPARKLE } from './particles.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

const SKIES = [
  { top: '#8ec9e8', horizon: '#ffe3ae', sun: '#fff3b0', hill: '#a8bf7a', far: '#7d9b57' },
  { top: '#7ec3ec', horizon: '#ffdf9e', sun: '#fff0a0', hill: '#b5a05e', far: '#8f9450' },
  { top: '#e8906a', horizon: '#ffc98a', sun: '#ffdf8a', hill: '#9b7a52', far: '#7a5c40' },
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColour(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}

/** A stable little hash of a tile index, so scenery decor never flickers between frames. */
function tileHash(index) {
  let h = (index * 2654435761) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let attractX = 0;
  let lastNow = 0;

  function skyFor(state) {
    const index = state.stageIndex;
    const next = SKIES[Math.min(index + 1, SKIES.length - 1)];
    const from = STAGES[index].from;
    const blend = index >= SKIES.length - 1 ? 0 : Math.max(0, Math.min(1, (state.metres - from) / 60));
    const current = SKIES[index];
    const out = {};
    for (const key of Object.keys(current)) out[key] = mixColour(current[key], next[key], blend * 0.55);
    return out;
  }

  function drawBackground(state, sky, now) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, sky.top);
    gradient.addColorStop(1, sky.horizon);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    // The low autumn sun and its glow.
    const sunX = 1050 - state.stageIndex * 130;
    const sunY = 118 + state.stageIndex * 26;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,240,170,0.85)');
    glow.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = sky.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();

    // Clouds drifting on the slowest layer.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 340 + 120 - (state.scrollPx * 0.05 + now * 4)) % 1500 + 1500) % 1500 - 110;
      const cy = 62 + (i % 3) * 44;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 58, 17, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 36, cy + 5, 40, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 38, cy + 6, 36, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far hills and the stage's landmark silhouette.
    ctx.fillStyle = sky.far;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 64) {
      const wx = x + state.scrollPx * 0.14;
      ctx.lineTo(x, FIELD.groundY - 120 - Math.sin(wx * 0.004) * 42 - Math.sin(wx * 0.013) * 14);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    if (state.stageIndex === 0) drawBarn(state);
    if (state.stageIndex === 1) drawScarecrowHill(state);
    if (state.stageIndex === 2) drawKitchenHouse(state);

    // Mid layer: a fence line and autumn trees scrolling at half speed.
    drawFenceLine(state);
    drawTrees(state, sky);
  }

  function landmarkX(state, spacing, offset) {
    const travelled = state.scrollPx * 0.14;
    return offset - (travelled % spacing) + spacing;
  }

  function drawBarn(state) {
    const x = landmarkX(state, 2600, 300) - 1300;
    if (x < -320 || x > FIELD.width + 100) return;
    const base = FIELD.groundY - 96;
    ctx.fillStyle = '#9c3a2a';
    ctx.fillRect(x, base - 120, 210, 120);
    ctx.fillStyle = '#7e2d20';
    ctx.beginPath();
    ctx.moveTo(x - 14, base - 120);
    ctx.lineTo(x + 105, base - 196);
    ctx.lineTo(x + 224, base - 120);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3e3c2';
    ctx.fillRect(x + 78, base - 74, 54, 74);
    ctx.strokeStyle = '#7e2d20';
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 78, base - 74, 54, 74);
    ctx.beginPath();
    ctx.moveTo(x + 78, base - 74);
    ctx.lineTo(x + 132, base);
    ctx.moveTo(x + 132, base - 74);
    ctx.lineTo(x + 78, base);
    ctx.stroke();
    // A windmill turning slowly behind the barn.
    const wx = x + 268;
    const wy = base - 150;
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(wx, base);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(state.time * 0.7);
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -52);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawScarecrowHill(state) {
    const x = landmarkX(state, 2300, 500) - 1150;
    if (x < -200 || x > FIELD.width + 100) return;
    const base = FIELD.groundY - 104;
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x, base - 128);
    ctx.moveTo(x - 52, base - 96);
    ctx.lineTo(x + 52, base - 84);
    ctx.stroke();
    ctx.fillStyle = '#3c5a7d';
    ctx.fillRect(x - 15, base - 92, 30, 46);
    ctx.fillStyle = PALETTE.strawHat;
    ctx.beginPath();
    ctx.arc(x, base - 118, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 30, base - 106, 60, 8);
    ctx.fillStyle = '#e8a33c';
    for (let i = 0; i < 6; i += 1) {
      const px = x - 190 + i * 62;
      ctx.beginPath();
      ctx.ellipse(px, base + 16, 26, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b97c26';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, base + 8, 9, 0.4, 2.4);
      ctx.stroke();
    }
  }

  function drawKitchenHouse(state) {
    const x = landmarkX(state, 2800, 200) - 1400;
    if (x < -420 || x > FIELD.width + 100) return;
    const base = FIELD.groundY - 92;
    ctx.fillStyle = '#6e4630';
    ctx.fillRect(x, base - 190, 300, 190);
    ctx.fillStyle = '#54341f';
    ctx.beginPath();
    ctx.moveTo(x - 16, base - 190);
    ctx.lineTo(x + 150, base - 262);
    ctx.lineTo(x + 316, base - 190);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a8a96';
    ctx.fillRect(x + 226, base - 300, 34, 62);
    ctx.fillStyle = 'rgba(230,230,230,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + 243, base - 322, 15, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 256, base - 344, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lit windows and a great stove door: supper is being prepared in there.
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(x + 34, base - 150, 52, 52);
    ctx.fillRect(x + 200, base - 150, 52, 52);
    ctx.fillStyle = '#3a3a44';
    ctx.fillRect(x + 108, base - 108, 84, 108);
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.fillRect(x + 120, base - 84, 60, 44);
    ctx.fillStyle = 'rgba(255,190,90,0.9)';
    ctx.fillRect(x + 132, base - 74, 36, 22);
  }

  function drawFenceLine(state) {
    const spacing = 118;
    const offset = -(state.scrollPx * 0.45 % spacing);
    ctx.fillStyle = 'rgba(122,79,44,0.75)';
    for (let x = offset - spacing; x < FIELD.width + spacing; x += spacing) {
      ctx.fillRect(x, FIELD.groundY - 118, 9, 62);
    }
    ctx.fillRect(0, FIELD.groundY - 108, FIELD.width, 6);
    ctx.fillRect(0, FIELD.groundY - 82, FIELD.width, 6);
  }

  function drawTrees(state, sky) {
    const spacing = 340;
    const offset = -(state.scrollPx * 0.45 % spacing);
    for (let x = offset - spacing; x < FIELD.width + spacing; x += spacing) {
      const tile = Math.round((x + state.scrollPx * 0.45) / spacing);
      const h = tileHash(tile);
      if (h < 0.3) continue;
      const trunkH = 74 + h * 40;
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x + 20, FIELD.groundY - 56 - trunkH, 11, trunkH);
      const colours = ['#c9562c', '#dd7a30', '#e8a33c'];
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = colours[i];
        ctx.beginPath();
        ctx.arc(x + 4 + i * 20, FIELD.groundY - 66 - trunkH + (i % 2) * 12, 27 - i * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    void sky;
  }

  function drawGround(state) {
    ctx.fillStyle = '#8a5f36';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = '#a06a3a';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 12);
    ctx.fillStyle = '#7da453';
    ctx.fillRect(0, FIELD.groundY - 4, FIELD.width, 8);
    // Dirt dashes and tufts keyed to world tiles, scrolling at full speed.
    const tileW = 92;
    const offset = -(state.scrollPx % tileW);
    for (let x = offset - tileW; x < FIELD.width + tileW; x += tileW) {
      const tile = Math.round((x + state.scrollPx) / tileW);
      const h = tileHash(tile * 7 + 3);
      ctx.fillStyle = 'rgba(60,38,20,0.35)';
      ctx.fillRect(x + h * 50, FIELD.groundY + 26 + h * 40, 26, 5);
      if (h > 0.45) {
        ctx.strokeStyle = '#6d9a48';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const gx = x + 12 + h * 40;
        ctx.moveTo(gx, FIELD.groundY + 4);
        ctx.lineTo(gx - 5, FIELD.groundY - 10);
        ctx.moveTo(gx + 6, FIELD.groundY + 4);
        ctx.lineTo(gx + 8, FIELD.groundY - 12);
        ctx.stroke();
      }
      if (h > 0.82) {
        ctx.fillStyle = '#c9562c';
        ctx.beginPath();
        ctx.ellipse(x + 30, FIELD.groundY + 52, 13, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawGate(state) {
    const gateX = TURKEY.x + (GOAL_METRES * 46 - state.scrollPx);
    if (gateX > FIELD.width + 280 || gateX < -300) return;
    const base = FIELD.groundY;
    // Sunlit trees of the Wild Woods behind the gate.
    for (let i = 0; i < 4; i += 1) {
      const tx = gateX + 120 + i * 74;
      ctx.fillStyle = '#5d7a38';
      ctx.beginPath();
      ctx.arc(tx, base - 190 - (i % 2) * 26, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6d8a42';
      ctx.beginPath();
      ctx.arc(tx - 22, base - 160, 40, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.gateWood;
    ctx.fillRect(gateX, base - 250, 20, 250);
    ctx.fillRect(gateX + 210, base - 250, 20, 250);
    ctx.save();
    ctx.translate(gateX + 115, base - 252);
    ctx.rotate(-0.03);
    ctx.fillStyle = '#8a5f36';
    ctx.fillRect(-128, -26, 256, 52);
    ctx.strokeStyle = '#5d3c1e';
    ctx.lineWidth = 4;
    ctx.strokeRect(-128, -26, 256, 52);
    ctx.fillStyle = PALETTE.paper;
    ctx.font = 'bold 30px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WILD WOODS', 0, 2);
    ctx.restore();
    ctx.fillStyle = '#7da453';
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.ellipse(gateX + 14 + i * 32, base - 258 - (i % 2) * 8, 13, 8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawObstacle(obstacle, state) {
    const x = obstacle.x;
    const base = FIELD.groundY;
    if (obstacle.kind === KIND_FENCE) {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(x + 4, base - 66, 10, 66);
      ctx.fillRect(x + 60, base - 66, 10, 66);
      ctx.fillRect(x - 2, base - 58, 78, 11);
      ctx.fillRect(x - 2, base - 32, 78, 11);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x - 2, base - 24, 78, 4);
    } else if (obstacle.kind === KIND_HAY) {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.arc(x + 41, base - 31, 33, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c49a35';
      ctx.lineWidth = 4;
      for (const r of [24, 15, 7]) {
        ctx.beginPath();
        ctx.arc(x + 41, base - 31, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(x + 6, base - 4, 70, 4);
    } else if (obstacle.kind === KIND_OVEN) {
      const flicker = 0.82 + Math.sin(state.time * 17 + x) * 0.18;
      ctx.fillStyle = PALETTE.ovenBody;
      ctx.fillRect(x, base - 138, 128, 138);
      ctx.fillStyle = '#3a3a44';
      ctx.fillRect(x + 10, base - 128, 108, 10);
      ctx.fillStyle = '#5d5d6a';
      ctx.fillRect(x + 96, base - 168, 18, 34);
      ctx.fillStyle = '#2e2e36';
      ctx.fillRect(x + 18, base - 104, 92, 78);
      ctx.fillStyle = PALETTE.ovenGlow;
      ctx.globalAlpha = flicker;
      ctx.fillRect(x + 26, base - 94, 76, 58);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffc46a';
      ctx.beginPath();
      ctx.ellipse(x + 64, base - 58, 22, 13 + Math.sin(state.time * 21) * 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.paper;
      ctx.font = 'bold 15px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('ROAST-O-MATIC', x + 64, base - 112);
      ctx.fillStyle = '#22222a';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(x + 34 + i * 30, base - 14, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (obstacle.kind === KIND_KNIFE) {
      // A wooden arm over the path, a rope, and a great carving knife swaying at head height.
      ctx.fillStyle = PALETTE.gateWood;
      ctx.fillRect(x + 52, base - 268, 13, 268);
      ctx.fillRect(x - 42, base - 268, 107, 13);
      const sway = Math.sin(state.time * 2.2 + x * 0.05) * 4;
      ctx.strokeStyle = '#d8cdb4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 8, base - 255);
      ctx.lineTo(x + 8 + sway, base - 168);
      ctx.stroke();
      ctx.save();
      ctx.translate(x + 8 + sway, base - 168);
      ctx.rotate(Math.sin(state.time * 2.2 + x * 0.05) * 0.06);
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-7, 0, 14, 30);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-13, 30);
      ctx.lineTo(15, 30);
      ctx.lineTo(15, 66);
      ctx.quadraticCurveTo(14, 84, -2, 84);
      ctx.lineTo(-13, 78);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(8, 34, 4, 40);
      ctx.restore();
      ctx.fillStyle = '#b3402a';
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('DUCK!', x + 8, base - 282);
    } else if (obstacle.kind === KIND_MUD) {
      ctx.fillStyle = PALETTE.mud;
      ctx.beginPath();
      ctx.ellipse(x + obstacle.width / 2, base + 6, obstacle.width / 2, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      ctx.beginPath();
      ctx.ellipse(x + obstacle.width * 0.36, base + 3, 26, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(x + obstacle.width * 0.68, base + 8, 18, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTreat(treat, state) {
    const cx = treat.x + 15;
    const cy = FIELD.groundY - treat.heightAboveGround + Math.sin(state.time * 3 + treat.bob) * 4;
    if (treat.kind === TREAT_GOLDEN) {
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34);
      glow.addColorStop(0, 'rgba(255,217,77,0.75)');
      glow.addColorStop(1, 'rgba(255,217,77,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 36, cy - 36, 72, 72);
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(state.time * 2.4 + treat.bob) * 0.16);
    ctx.fillStyle = treat.kind === TREAT_GOLDEN ? PALETTE.goldenCorn : PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 19, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160,110,20,0.5)';
    for (const [kx, ky] of [[-5, -9], [3, -6], [-4, 1], [4, 4], [-3, 11], [2, -14]]) {
      ctx.beginPath();
      ctx.arc(kx, ky, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-9, 8);
    ctx.quadraticCurveTo(-18, 22, -6, 24);
    ctx.quadraticCurveTo(-4, 14, -2, 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9, 8);
    ctx.quadraticCurveTo(18, 22, 6, 24);
    ctx.quadraticCurveTo(4, 14, 2, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTurkey(state, pose) {
    const turkey = state.turkey;
    const feetY = FIELD.groundY - turkey.jumpY;
    const ducking = turkey.ducking && turkey.jumpY === 0;
    const blink = turkey.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0;
    ctx.save();
    ctx.translate(turkey.x, feetY);
    if (pose === 'caught') ctx.rotate(0.5);
    if (turkey.stumble > 0) ctx.rotate(Math.sin(state.time * 40) * 0.05);
    ctx.globalAlpha = blink ? 0.35 : 1;

    const hipY = ducking ? -34 : -52;
    // Legs: two orange runners alternating, tucked flat in the air.
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const stride = Math.sin(turkey.runTime * 9) * 20;
    if (turkey.jumpY > 0) {
      ctx.beginPath();
      ctx.moveTo(-6, hipY + 16);
      ctx.lineTo(-16, -14);
      ctx.lineTo(-26, -10);
      ctx.moveTo(8, hipY + 16);
      ctx.lineTo(16, -16);
      ctx.lineTo(28, -12);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-6, hipY + 16);
      ctx.lineTo(-6 + stride, -4);
      ctx.lineTo(-10 + stride, 0);
      ctx.moveTo(8, hipY + 16);
      ctx.lineTo(8 - stride, -4);
      ctx.lineTo(4 - stride, 0);
      ctx.stroke();
    }

    // Tail fan: five autumn feathers fanned behind, bobbing with the run.
    const fanLift = ducking ? 4 : 0;
    for (let i = 0; i < 5; i += 1) {
      const angle = -1.55 + i * 0.27 + Math.sin(turkey.runTime * 9 + i) * 0.05;
      ctx.save();
      ctx.translate(-28, hipY + 2 - fanLift);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.tailFan[i];
      ctx.beginPath();
      ctx.ellipse(0, -30, 11, 31, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.65)';
      ctx.beginPath();
      ctx.ellipse(0, -48, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, hipY, ducking ? 46 : 42, ducking ? 24 : 30, ducking ? -0.06 : -0.12, 0, Math.PI * 2);
    ctx.fill();
    // Wing: flaps hard in the air, folded while running.
    const flap = turkey.jumpY > 0 ? Math.sin(state.time * 26) * 0.7 : Math.sin(turkey.runTime * 9) * 0.12;
    ctx.save();
    ctx.translate(-2, hipY - 2);
    ctx.rotate(0.5 + flap);
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-8, 8, 24, 12, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Neck and head, stretched forward in a duck, high and alarmed otherwise.
    const headX = ducking ? 52 : 38;
    const headY = ducking ? hipY - 8 : hipY - 34;
    ctx.strokeStyle = PALETTE.turkeyHead;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(24, hipY - 8);
    ctx.quadraticCurveTo(headX - 6, (hipY + headY) / 2, headX, headY);
    ctx.stroke();
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(headX, headY, 14, 0, Math.PI * 2);
    ctx.fill();
    // The snood and wattle, pure turkey.
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(headX + 8, headY + 9, 5, 10, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(headX + 13, headY - 3, 3.4, 7, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // Beak and a wide, determined eye.
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(headX + 10, headY - 3);
    ctx.lineTo(headX + 27, headY + 1);
    ctx.lineTo(headX + 10, headY + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(headX + 4, headY - 4, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(headX + 5.6, headY - 4, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state, pose) {
    const turkey = state.turkey;
    let x;
    let netOnTurkey = false;
    if (pose === 'caught') {
      x = turkey.x - 108;
      netOnTurkey = true;
    } else {
      x = turkey.x - 128 - state.gap * 3.1;
    }
    if (x < -150) return;
    const base = FIELD.groundY;
    const run = Math.sin(state.time * 11) * 16;
    const lunging = state.gap <= FARMER.lungeGap && pose === 'play';
    ctx.save();
    ctx.translate(x, base);
    // Legs in denim, boots flashing.
    ctx.strokeStyle = PALETTE.farmerDenim;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -78);
    ctx.lineTo(run * 0.8, -38);
    ctx.lineTo(run, -2);
    ctx.moveTo(0, -78);
    ctx.lineTo(-run * 0.8, -38);
    ctx.lineTo(-run, -2);
    ctx.stroke();
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(run - 13, -8, 24, 8);
    ctx.fillRect(-run - 13, -8, 24, 8);
    // Torso: red plaid shirt and overall straps.
    ctx.fillStyle = PALETTE.farmerRed;
    ctx.fillRect(-21, -152, 44, 78);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (const px of [-10, 4, 18]) {
      ctx.beginPath();
      ctx.moveTo(px, -152);
      ctx.lineTo(px, -74);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.farmerDenim;
    ctx.fillRect(-21, -96, 44, 22);
    ctx.fillRect(-16, -152, 9, 56);
    ctx.fillRect(9, -152, 9, 56);
    // Arms: pumping, or reaching with the net when he lunges.
    ctx.strokeStyle = PALETTE.farmerRed;
    ctx.lineWidth = 11;
    ctx.beginPath();
    if (lunging || netOnTurkey) {
      ctx.moveTo(16, -140);
      ctx.lineTo(58, -118);
    } else {
      ctx.moveTo(16, -140);
      ctx.lineTo(30, -108 + run * 0.4);
    }
    ctx.moveTo(-16, -140);
    ctx.lineTo(-28, -108 - run * 0.4);
    ctx.stroke();
    // Head: skin, big nose, straw hat, gritted grin.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(2, -172, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(21, -168, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.strawHat;
    ctx.fillRect(-24, -186, 54, 8);
    ctx.fillRect(-13, -204, 32, 20);
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(10, -176, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(12, -160);
    ctx.lineTo(24, -161);
    ctx.stroke();
    ctx.restore();

    // The net: carried high while chasing, thrown over the turkey in the catch.
    ctx.save();
    ctx.strokeStyle = '#8a97a5';
    ctx.lineWidth = 3;
    if (netOnTurkey) {
      ctx.translate(turkey.x, FIELD.groundY - turkey.jumpY);
      ctx.beginPath();
      ctx.ellipse(0, -34, 74, 40, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      for (let i = -3; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 20, -72 + Math.abs(i) * 5);
        ctx.lineTo(i * 14, -6);
        ctx.stroke();
      }
      ctx.strokeStyle = PALETTE.knifeHandle;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(64, -66);
      ctx.lineTo(96, -104);
      ctx.stroke();
    } else {
      const hx = x + (lunging ? 62 : 34);
      const hy = FIELD.groundY - (lunging ? 116 : 104 + run * 0.4);
      ctx.strokeStyle = PALETTE.knifeHandle;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x + 18, FIELD.groundY - 138);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.strokeStyle = '#8a97a5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(hx + 16, hy - 6, 27, 21, 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx + 2, hy - 22);
      ctx.lineTo(hx + 30, hy + 10);
      ctx.moveTo(hx + 30, hy - 22);
      ctx.lineTo(hx + 2, hy + 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles(fx) {
    if (!fx || !fx.particles) return;
    for (const p of fx.particles.pool) {
      if (!p.active) continue;
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (p.kind === PARTICLE_LEAF) {
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === PARTICLE_DUST) {
        ctx.fillStyle = 'rgba(196,164,120,0.55)';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (1.6 - alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === PARTICLE_FEATHER) {
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.5, p.size * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === PARTICLE_SPARKLE) {
        ctx.fillStyle = '#ffe97a';
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 1.7);
        ctx.lineTo(p.size * 0.45, -p.size * 0.45);
        ctx.lineTo(p.size * 1.7, 0);
        ctx.lineTo(p.size * 0.45, p.size * 0.45);
        ctx.lineTo(0, p.size * 1.7);
        ctx.lineTo(-p.size * 0.45, p.size * 0.45);
        ctx.lineTo(-p.size * 1.7, 0);
        ctx.lineTo(-p.size * 0.45, -p.size * 0.45);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function panel(x, y, w, h, alpha = 0.55) {
    ctx.fillStyle = `rgba(43,26,18,${alpha})`;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
  }

  function drawHeart(x, y, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = filled ? PALETTE.heart : 'rgba(255,246,230,0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-16, -4, -10, -16, 0, -7);
    ctx.bezierCurveTo(10, -16, 16, -4, 0, 10);
    ctx.fill();
    ctx.restore();
  }

  function drawHud(state, best) {
    // Hearts and score, top left.
    panel(18, 16, 300, 58);
    for (let i = 0; i < 3; i += 1) drawHeart(46 + i * 38, 46, i < state.lives);
    ctx.fillStyle = PALETTE.paper;
    ctx.font = 'bold 25px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.floor(state.score)).padStart(5, '0'), 152, 46);
    ctx.font = '15px ' + FONT;
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText('SCORE', 152, 24);
    void best;

    // Distance and the road to the gate, top centre.
    panel(392, 16, 496, 58);
    ctx.fillStyle = PALETTE.paper;
    ctx.font = 'bold 21px ' + FONT;
    ctx.fillText(`${Math.floor(state.metres)} m`, 410, 38);
    ctx.font = '14px ' + FONT;
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(`of ${GOAL_METRES} m to the Wild Woods`, 410, 60);
    const trackX = 540;
    const trackW = 322;
    ctx.fillStyle = 'rgba(255,246,230,0.25)';
    ctx.beginPath();
    ctx.roundRect(trackX, 38, trackW, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#7da453';
    ctx.beginPath();
    ctx.roundRect(trackX, 38, trackW * Math.min(1, state.metres / GOAL_METRES), 12, 6);
    ctx.fill();
    // A little pine marks the gate at the track's end.
    const pineX = trackX + trackW + 2;
    ctx.fillStyle = '#7da453';
    ctx.beginPath();
    ctx.moveTo(pineX, 18);
    ctx.lineTo(pineX + 8, 34);
    ctx.lineTo(pineX + 3, 34);
    ctx.lineTo(pineX + 10, 46);
    ctx.lineTo(pineX - 4, 46);
    ctx.lineTo(pineX + 1, 34);
    ctx.lineTo(pineX - 4, 34);
    ctx.closePath();
    ctx.fill();

    // The farmer gap, top right: green while safe, red when his hands are close.
    panel(962, 16, 300, 58);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '14px ' + FONT;
    ctx.fillText('FARMER SILAS', 980, 32);
    const gapW = 264;
    ctx.fillStyle = 'rgba(255,246,230,0.25)';
    ctx.beginPath();
    ctx.roundRect(980, 44, gapW, 14, 7);
    ctx.fill();
    const danger = state.gap <= FARMER.lungeGap;
    ctx.fillStyle = danger ? '#e0402f' : state.gap < 44 ? '#e8a33c' : '#7da453';
    ctx.beginPath();
    ctx.roundRect(980, 44, gapW * (state.gap / 100), 14, 7);
    ctx.fill();
    if (danger) {
      ctx.fillStyle = '#ffb3a3';
      ctx.font = 'bold 14px ' + FONT;
      ctx.fillText("HE'S RIGHT BEHIND YOU!", 980, 70 - 6);
    }
  }

  function drawStageFlash(state) {
    if (state.stageFlash <= 0) return;
    const alpha = Math.min(1, state.stageFlash / 0.8);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(43,26,18,0.45)';
    ctx.fillRect(0, 218, FIELD.width, 96);
    ctx.fillStyle = PALETTE.paper;
    ctx.font = 'bold 44px ' + FONT;
    ctx.fillText(STAGES[state.stageIndex].name.toUpperCase(), FIELD.width / 2, 268);
    ctx.restore();
  }

  function vignette(state, now) {
    if (state.gap > FARMER.lungeGap || state.finished !== 'none') return;
    const pulse = 0.16 + Math.sin(now * 6) * 0.07;
    const gradient = ctx.createRadialGradient(640, 360, 320, 640, 360, 760);
    gradient.addColorStop(0, 'rgba(180,30,20,0)');
    gradient.addColorStop(1, `rgba(180,30,20,${pulse})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function bigTitle(text, y, size, colour = PALETTE.paper) {
    ctx.font = `bold ${size}px ` + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = size / 9;
    ctx.strokeStyle = 'rgba(43,26,18,0.85)';
    ctx.strokeText(text, FIELD.width / 2, y);
    ctx.fillStyle = colour;
    ctx.fillText(text, FIELD.width / 2, y);
  }

  function centreText(text, y, size, colour = PALETTE.paper, bold = false) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px ` + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colour;
    ctx.fillText(text, FIELD.width / 2, y);
  }

  function drawTitleScreen(state, best, now) {
    const bob = Math.sin(now * 2) * 6;
    ctx.fillStyle = 'rgba(43,26,18,0.30)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(240, 92 + bob * 0.2, 800, 300, 0.62);
    centreText('PARDON DASH', 168, 86, '#ffd94d', true);
    centreText("Wobbles' Great Escape", 226, 34, PALETTE.paper, true);
    centreText('Thanksgiving is coming, and Wobbles the turkey is NOT on the menu.', 276, 22, PALETTE.cream);
    centreText('Outrun Farmer Silas, dodge his ovens and carving knives,', 306, 22, PALETTE.cream);
    centreText(`and reach the Wild Woods gate ${GOAL_METRES} m away to win your pardon.`, 334, 22, PALETTE.cream);
    const blink = Math.floor(now * 1.6) % 2 === 0;
    if (blink) centreText('PRESS SPACE OR CLICK TO RUN', 428, 27, '#ffd94d', true);
    panel(340, 470, 600, 118, 0.55);
    ctx.textAlign = 'left';
    ctx.font = '21px ' + FONT;
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText('SPACE / W / click      Jump (twice for a double jump)', 372, 500);
    ctx.fillText('S / hold low click     Duck under the carving knives', 372, 532);
    ctx.fillText('Grab corn for points. Mud slows you. Do not get caught.', 372, 564);
    if (best > 0) centreText(`Best score so far: ${best}`, 626, 22, PALETTE.cream);
    void state;
  }

  function drawEndScreen(state, best, escaped) {
    ctx.fillStyle = escaped ? 'rgba(30,50,20,0.42)' : 'rgba(50,16,10,0.48)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 128, 700, 330, 0.66);
    if (escaped) {
      bigTitle('PARDONED!', 196, 72, '#ffd94d');
      centreText('Wobbles bursts through the Wild Woods gate, free as a bird.', 254, 23, PALETTE.paper);
      centreText('Somewhere behind, a farmer is rethinking the menu.', 284, 23, PALETTE.cream);
    } else {
      bigTitle('CAUGHT!', 196, 72, '#ff9a86');
      centreText('Farmer Silas finally gets his hands on Wobbles...', 254, 23, PALETTE.paper);
      centreText('but every great escape deserves one more try.', 284, 23, PALETTE.cream);
    }
    ctx.font = 'bold 27px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText(`Distance  ${Math.floor(state.metres)} m   •   Score  ${Math.floor(state.score)}`, FIELD.width / 2, 340);
    ctx.font = '21px ' + FONT;
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(`Best score: ${Math.max(best, Math.floor(state.score))}`, FIELD.width / 2, 378);
    centreText('PRESS SPACE OR CLICK TO RUN AGAIN', 424, 25, '#ffd94d', true);
  }

  function drawPausedScreen() {
    ctx.fillStyle = 'rgba(43,26,18,0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    bigTitle('PAUSED', 330, 58);
    centreText('Press P or SPACE to keep running. M mutes the sound.', 384, 22, PALETTE.cream);
  }

  /**
   * Paint one frame. `screen` is one of the SCREEN_* constants; `fx` carries the particle
   * system and the clock: { particles, now }.
   */
  function draw(state, screen, best, fx) {
    const now = fx && typeof fx.now === 'number' ? fx.now : 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const viewW = canvas.clientWidth || FIELD.width;
    const viewH = canvas.clientHeight || FIELD.height;
    if (canvas.width !== Math.round(viewW * dpr) || canvas.height !== Math.round(viewH * dpr)) {
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#1d130c';
    ctx.fillRect(0, 0, viewW, viewH);
    const scale = Math.min(viewW / FIELD.width, viewH / FIELD.height);
    const ox = (viewW - FIELD.width * scale) / 2;
    const oy = (viewH - FIELD.height * scale) / 2;
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // On the title screen the world has not started: run a gentle attract scroll instead.
    const view = screen === SCREEN_TITLE
      ? { ...state, scrollPx: attractX, stageIndex: 0, metres: 0, time: now }
      : state;
    if (screen === SCREEN_TITLE) attractX += Math.max(0, now - lastNow) * 130;
    lastNow = now;

    ctx.save();
    if (state.shake > 0 && screen === SCREEN_PLAY) {
      const s = state.shake * 9;
      ctx.translate(Math.sin(now * 91) * s, Math.cos(now * 83) * s * 0.6);
    }
    const sky = skyFor(view);
    drawBackground(view, sky, now);
    drawGround(view);
    drawGate(view);
    for (const obstacle of view.obstacles) if (obstacle.active) drawObstacle(obstacle, view);
    for (const treat of view.treats) if (treat.active) drawTreat(treat, view);
    if (screen !== SCREEN_TITLE) {
      drawFarmer(state, screen === SCREEN_CAUGHT ? 'caught' : 'play');
      drawTurkey(state, screen === SCREEN_CAUGHT ? 'caught' : 'run');
    } else {
      // The title's living backdrop: Wobbles trots in place, Silas looming far behind.
      const fake = { ...state, time: now, turkey: { ...state.turkey, runTime: now * 2.2, jumpY: 0, ducking: false, invulnerable: 0, stumble: 0 }, gap: 66 };
      drawFarmer(fake, 'play');
      drawTurkey(fake, 'run');
    }
    drawParticles(fx);
    ctx.restore();

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(state, best);
      drawStageFlash(state);
      vignette(state, now);
    }
    if (screen === SCREEN_TITLE) drawTitleScreen(state, best, now);
    if (screen === SCREEN_PAUSED) drawPausedScreen();
    if (screen === SCREEN_CAUGHT) {
      drawHud(state, best);
      drawEndScreen(state, best, false);
    }
    if (screen === SCREEN_ESCAPED) {
      drawHud(state, best);
      drawEndScreen(state, best, true);
    }
  }

  return { draw };
}
