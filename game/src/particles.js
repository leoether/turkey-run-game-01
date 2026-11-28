// One pooled particle system for everything that drifts, puffs or bursts: autumn leaves
// falling through the scene, dust kicked up by running feet, feathers knocked loose by a
// crash, sparkles off a corn cob and the leaf-confetti of a pardon won. Nothing allocates
// after creation; dead particles are recycled in place.
import { POOL } from './config.js';

export const PARTICLE_LEAF = 0;
export const PARTICLE_DUST = 1;
export const PARTICLE_FEATHER = 2;
export const PARTICLE_SPARKLE = 3;

const LEAF_COLOURS = ['#d2691e', '#e8a33c', '#b3402a', '#c96a2c', '#8a3b2e'];

export function createParticles(random) {
  const pool = [];
  for (let index = 0; index < POOL.particles; index += 1) {
    pool.push({ active: false, kind: 0, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, spin: 0, angle: 0, colour: '#ffffff' });
  }

  function spawn(kind, x, y, options = {}) {
    for (let index = 0; index < pool.length; index += 1) {
      const p = pool[index];
      if (p.active) continue;
      p.active = true;
      p.kind = kind;
      p.x = x;
      p.y = y;
      p.vx = options.vx ?? 0;
      p.vy = options.vy ?? 0;
      p.maxLife = options.life ?? 1;
      p.life = p.maxLife;
      p.size = options.size ?? 5;
      p.spin = options.spin ?? 0;
      p.angle = random() * Math.PI * 2;
      p.colour = options.colour ?? LEAF_COLOURS[Math.floor(random() * LEAF_COLOURS.length)];
      return;
    }
  }

  function burst(kind, x, y, count, options = {}) {
    for (let index = 0; index < count; index += 1) {
      const angle = random() * Math.PI * 2;
      const speed = (options.speed ?? 120) * (0.35 + random() * 0.85);
      spawn(kind, x, y, {
        vx: Math.cos(angle) * speed + (options.vx ?? 0),
        vy: Math.sin(angle) * speed - (options.lift ?? 40),
        life: (options.life ?? 0.7) * (0.6 + random() * 0.7),
        size: (options.size ?? 5) * (0.7 + random() * 0.7),
        spin: (random() - 0.5) * 9,
        colour: options.colour,
      });
    }
  }

  function update(dt, windX) {
    for (let index = 0; index < pool.length; index += 1) {
      const p = pool[index];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      if (p.kind === PARTICLE_LEAF) {
        p.vy = Math.min(p.vy + 26 * dt, 46);
        p.vx += (windX - p.vx) * 0.7 * dt;
        p.x += (p.vx + Math.sin(p.angle * 3) * 22) * dt;
      } else if (p.kind === PARTICLE_DUST) {
        p.vx += (windX * 0.6 - p.vx) * 2.2 * dt;
        p.vy -= 26 * dt;
      } else if (p.kind === PARTICLE_FEATHER) {
        p.vy = Math.min(p.vy + 300 * dt, 130);
        p.vx += (windX * 0.4 - p.vx) * 1.4 * dt;
      } else {
        p.vy += 60 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
    }
  }

  return { pool, spawn, burst, update };
}
