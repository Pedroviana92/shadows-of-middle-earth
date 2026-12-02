export class VFXManager {
  constructor() {
    this.particles = [];
    this.floatingTexts = [];
    this.slashArcs = [];
    this.shockwaves = [];
    this.lightningBolts = [];
    this.afterimages = [];
    this.telegraphs = [];
    this.ambientParticles = [];
  }

  clearCombat() {
    this.particles = [];
    this.floatingTexts = [];
    this.slashArcs = [];
    this.shockwaves = [];
    this.lightningBolts = [];
    this.afterimages = [];
    this.telegraphs = [];
  }

  seedAmbient(arenaW, arenaH, color, count = 40) {
    this.ambientParticles = [];
    for (let i = 0; i < count; i++) {
      this.ambientParticles.push({
        x: Math.random() * arenaW,
        y: Math.random() * arenaH,
        vx: (Math.random() - 0.5) * 18,
        vy: -10 - Math.random() * 22,
        size: 1.5 + Math.random() * 2.5,
        alpha: 0.25 + Math.random() * 0.5,
        color,
        life: Math.random() * 4,
      });
    }
  }

  spawnBurst(x, y, color, count = 12, speed = 170, size = 4, life = 0.45) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: size * (0.6 + Math.random() * 0.7),
        color,
        life: life * (0.65 + Math.random() * 0.5),
        maxLife: life,
        gravity: 0,
      });
    }
  }

  spawnSlash(x, y, angle, radius, spread, color, duration = 0.16, lineWidth = 10) {
    this.slashArcs.push({
      x,
      y,
      angle,
      radius,
      spread,
      color,
      life: duration,
      maxLife: duration,
      lineWidth,
    });
  }

  spawnShockwave(x, y, maxRadius, color, duration = 0.35, lineWidth = 5) {
    this.shockwaves.push({
      x,
      y,
      radius: 10,
      maxRadius,
      color,
      life: duration,
      maxLife: duration,
      lineWidth,
    });
  }

  spawnLightning(x1, y1, x2, y2, color = '#9be8ff', duration = 0.2) {
    const points = [{ x: x1, y: y1 }];
    const segments = 5;
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      points.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 26,
      });
    }
    points.push({ x: x2, y: y2 });
    this.lightningBolts.push({ points, color, life: duration, maxLife: duration });
  }

  spawnAfterimage(x, y, color, radius = 18) {
    this.afterimages.push({ x, y, color, radius, life: 0.24, maxLife: 0.24 });
  }

  spawnTelegraph(telegraph) {
    // { type: 'circle' | 'line', x, y, radius, x2, y2, width, duration, color }
    this.telegraphs.push({
      ...telegraph,
      life: telegraph.duration,
      maxLife: telegraph.duration,
    });
  }

  spawnText(x, y, text, color = '#fff', size = 18, big = false) {
    this.floatingTexts.push({
      x: x + (Math.random() - 0.5) * 18,
      y: y - 16,
      vy: big ? -58 : -44,
      text: String(text),
      color,
      size: big ? size + 5 : size,
      life: big ? 0.95 : 0.72,
      maxLife: big ? 0.95 : 0.72,
    });
  }

  update(dt, arenaW, arenaH) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.93;
      p.vy *= 0.93;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }

    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].life -= dt;
      if (this.slashArcs[i].life <= 0) this.slashArcs.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = 1 - s.life / s.maxLife;
      s.radius = s.maxRadius * (0.15 + 0.85 * (1 - Math.pow(1 - p, 2)));
    }

    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].life -= dt;
      if (this.lightningBolts[i].life <= 0) this.lightningBolts.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      this.telegraphs[i].life -= dt;
      if (this.telegraphs[i].life <= 0) this.telegraphs.splice(i, 1);
    }

    for (const a of this.ambientParticles) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      if (a.y < -20) {
        a.y = arenaH + 20;
        a.x = Math.random() * arenaW;
      }
      if (a.x < -20) a.x = arenaW + 20;
      if (a.x > arenaW + 20) a.x = -20;
    }
  }
}
