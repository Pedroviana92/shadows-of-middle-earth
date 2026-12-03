// Hades-style 2.5D isometric arena & painterly cel-shaded Lord of the Rings renderer
import { drawDetailedHero, drawDetailedEnemy } from './art.js';
import { getControlScheme } from './input.js';

export const ARENA = {
  rx: 1620,
  ry: 1080,
};

export const BOSS_ARENA = {
  rx: 1020,
  ry: 650,
};

export const HUB_ARENA = {
  rx: 690,
  ry: 430,
};

// Children of Morta-inspired bold entity scale so heroes, enemies & bosses stand out cleanly
export const ENTITY_SCALE = 1.22;

export function isInsideArena(x, y, margin = 24, bounds = ARENA) {
  const rx = bounds.rx - margin;
  const ry = bounds.ry - margin;
  const nx = Math.abs(x) / rx;
  const ny = Math.abs(y) / ry;
  return nx <= 1 && ny <= 1 && nx + ny <= 1.48;
}

export function clampToArena(x, y, margin = 24, bounds = ARENA) {
  const rx = bounds.rx - margin;
  const ry = bounds.ry - margin;
  let nx = Math.max(-1, Math.min(1, x / rx));
  let ny = Math.max(-1, Math.min(1, y / ry));
  const sum = Math.abs(nx) + Math.abs(ny);
  if (sum > 1.48) {
    const excess = (sum - 1.48) * 0.5;
    nx -= Math.sign(nx) * excess;
    ny -= Math.sign(ny) * excess;
  }
  return { x: nx * rx, y: ny * ry };
}

export function getArenaPolygon(scale = 1, bounds = ARENA) {
  const rx = bounds.rx * scale;
  const ry = bounds.ry * scale;
  const c = 0.48;
  return [
    { x: -rx * c, y: -ry },
    { x: rx * c, y: -ry },
    { x: rx, y: -ry * c },
    { x: rx, y: ry * c },
    { x: rx * c, y: ry },
    { x: -rx * c, y: ry },
    { x: -rx, y: ry * c },
    { x: -rx, y: -ry * c },
  ];
}

// Cross-browser CanvasRenderingContext2D.roundRect polyfill for older Safari (<15.4) & Firefox (<112)
export function ensureCanvasRoundRect(ctx) {
  if (!ctx || typeof ctx.roundRect === 'function') return;
  ctx.roundRect = function roundRectPolyfill(x, y, w, h, radii = 0) {
    let tl = 0;
    let tr = 0;
    let br = 0;
    let bl = 0;
    if (typeof radii === 'number') {
      tl = tr = br = bl = Math.max(0, radii);
    } else if (Array.isArray(radii)) {
      if (radii.length === 1) tl = tr = br = bl = Math.max(0, radii[0] || 0);
      else if (radii.length === 2) {
        tl = br = Math.max(0, radii[0] || 0);
        tr = bl = Math.max(0, radii[1] || 0);
      } else {
        tl = Math.max(0, radii[0] || 0);
        tr = Math.max(0, radii[1] || 0);
        br = Math.max(0, radii[2] || 0);
        bl = Math.max(0, radii[3] || 0);
      }
    }
    const maxR = Math.min(Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    tl = Math.min(tl, maxR);
    tr = Math.min(tr, maxR);
    br = Math.min(br, maxR);
    bl = Math.min(bl, maxR);
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    if (tr > 0) this.quadraticCurveTo(x + w, y, x + w, y + tr);
    this.lineTo(x + w, y + h - br);
    if (br > 0) this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    this.lineTo(x + bl, y + h);
    if (bl > 0) this.quadraticCurveTo(x, y + h, x, y + h - bl);
    this.lineTo(x, y + tl);
    if (tl > 0) this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
  };
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    ensureCanvasRoundRect(this.ctx);
    this.time = 0;
    this.camera = { x: 0, y: 0, shakeX: 0, shakeY: 0, zoom: 1 };
    this.width = 0;
    this.height = 0;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, window.innerWidth || 1280);
    const h = Math.max(240, window.innerHeight || 720);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
    // Closer Children-of-Morta camera zoom so one viewport only reveals a single cavern or corridor at a time!
    this.baseZoom = Math.min(1.32, Math.max(1.12, Math.min(w / 1020, h / 620)));
    this.camera.zoom = this.baseZoom;
  }

  screenToWorld(sx, sy) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.52;
    return {
      x: (sx - cx) / this.camera.zoom + this.camera.x,
      y: (sy - cy) / this.camera.zoom + this.camera.y,
    };
  }

  render(state, dt) {
    if (this.width !== window.innerWidth || this.height !== window.innerHeight) {
      this.resize();
    }
    this.time += dt;
    const ctx = this.ctx;
    const { biome, player, enemies, projectiles, pillars, doors, pickups, vfx, portals, ringActive, hobbitNpc } = state;
    const pal = biome.palette;
    const bounds = state.bounds || ARENA;

    // Slightly wider scenic zoom in Rivendell Hub; closer dungeon-crawler zoom in combat & boss rooms
    const baseZoom = this.baseZoom || 1.16;
    this.camera.zoom = state.isHub ? Math.min(1.04, baseZoom * 0.86) : baseZoom;

    // Smooth camera directly tracking the player across the large explorable chamber / Rivendell courtyard
    const halfViewW = (this.width * 0.5) / this.camera.zoom;
    const halfViewH = (this.height * 0.5) / this.camera.zoom;
    const maxCamX = Math.max(0, bounds.rx - halfViewW + 140);
    const maxCamY = Math.max(0, bounds.ry - halfViewH + 140);
    const targetCamX = Math.max(-maxCamX, Math.min(maxCamX, player.x));
    const targetCamY = Math.max(-maxCamY, Math.min(maxCamY, player.y));
    this.camera.x += (targetCamX - this.camera.x) * Math.min(1, dt * 8);
    this.camera.y += (targetCamY - this.camera.y) * Math.min(1, dt * 8);

    let shakeX = 0;
    let shakeY = 0;
    if (state.shake > 0.2) {
      shakeX = (Math.random() - 0.5) * state.shake * 2;
      shakeY = (Math.random() - 0.5) * state.shake * 2;
    }

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, this.width, this.height);

    const bgGrad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.48,
      50,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.78
    );
    bgGrad.addColorStop(0, pal.chasmGlow);
    bgGrad.addColorStop(0.65, pal.ambientLight || 'rgba(0,0,0,0)');
    bgGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.width * 0.5 + shakeX, this.height * 0.52 + shakeY);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    if (state.isHub) {
      this.drawRivendellValleyBackdrop(ctx, bounds);
    }

    this.drawArenaBase(ctx, biome, state, bounds);
    this.drawDecorFloor(ctx, state.decor);
    // Draw recessed Chasm pits strictly on the floor layer so players & props NEVER clip underneath them!
    if (state.walls) {
      for (const w of state.walls) {
        if (w.style === 'chasm') this.drawDungeonWall(ctx, w, biome);
      }
    }
    this.drawHazards(ctx, state.hazards);
    this.drawDoors(ctx, doors, state);

    if (portals && portals.length > 0) {
      for (const portal of portals) this.drawPortal(ctx, portal);
    }

    this.drawTelegraphs(ctx, vfx.telegraphs);
    this.drawShockwaves(ctx, vfx.shockwaves);

    for (const item of pickups) this.drawPickup(ctx, item);

    for (const img of vfx.afterimages) {
      const a = (img.life / img.maxLife) * 0.45;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = img.color;
      ctx.beginPath();
      ctx.ellipse(img.x, img.y - 12, img.radius * 0.75, img.radius * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const renderables = [];
    if (state.walls) {
      for (const w of state.walls) {
        if (w.style === 'chasm') continue;
        // Subdivide tall vertical dungeon walls into 72px depth-sorted slices so entities beside corridors sort accurately!
        if (w.h > 95) {
          const segs = Math.ceil(w.h / 72);
          const segH = w.h / segs;
          const startY = w.y - w.h * 0.5;
          for (let i = 0; i < segs; i++) {
            const sy = startY + (i + 0.5) * segH;
            renderables.push({
              y: sy + segH * 0.5,
              type: 'wall',
              obj: {
                ...w,
                y: sy,
                h: segH + 1,
                isSlice: true,
                isBottomSlice: i === segs - 1,
                isTopSlice: i === 0,
              },
            });
          }
        } else {
          renderables.push({ y: w.y + w.h * 0.5, type: 'wall', obj: w });
        }
      }
    }
    for (const p of pillars) renderables.push({ y: p.y + p.radius * 0.3, type: 'pillar', obj: p });
    for (const b of state.braziers) renderables.push({ y: b.y, type: 'brazier', obj: b });
    if (state.hubTrees) {
      for (const tree of state.hubTrees) renderables.push({ y: tree.y, type: 'mallorn', obj: tree });
    }
    if (state.hubStations) {
      for (const st of state.hubStations) renderables.push({ y: st.y, type: 'hub_station', obj: st });
    }
    if (state.barrels) {
      for (const bar of state.barrels) {
        if (!bar.exploded) renderables.push({ y: bar.y, type: 'barrel', obj: bar });
      }
    }
    if (state.treasures) {
      for (const tr of state.treasures) {
        if (!tr.collected) renderables.push({ y: tr.y, type: 'treasure', obj: tr });
      }
    }
    if (state.hiddenProps) {
      for (const hp of state.hiddenProps) {
        if (!hp.opened) renderables.push({ y: hp.y, type: 'hidden_prop', obj: hp });
      }
    }
    if (state.decor) {
      for (const dec of state.decor) {
        if (dec.type === 'banner') renderables.push({ y: dec.y, type: 'banner', obj: dec });
      }
    }
    if (state.protectedAllies) {
      for (const ally of state.protectedAllies) {
        if (!ally.dead) renderables.push({ y: ally.y, type: 'ally', obj: ally });
      }
    }
    if (hobbitNpc) renderables.push({ y: hobbitNpc.y, type: 'hobbit', obj: hobbitNpc });
    renderables.push({ y: player.y, type: 'player', obj: player });
    for (const e of enemies) {
      if (!e.dead) renderables.push({ y: e.y, type: 'enemy', obj: e });
    }
    renderables.sort((a, b) => a.y - b.y);

    for (const r of renderables) {
      if (r.type === 'wall') this.drawDungeonWall(ctx, r.obj, biome);
      else if (r.type === 'pillar') this.drawPillar(ctx, r.obj, biome);
      else if (r.type === 'brazier') this.drawBrazier(ctx, r.obj, biome);
      else if (r.type === 'mallorn') this.drawMallornTree(ctx, r.obj);
      else if (r.type === 'hub_station') this.drawHubStation(ctx, r.obj, state);
      else if (r.type === 'barrel') this.drawBarrel(ctx, r.obj);
      else if (r.type === 'treasure') this.drawTreasure(ctx, r.obj);
      else if (r.type === 'hidden_prop') this.drawHiddenProp(ctx, r.obj, state);
      else if (r.type === 'banner') this.drawBanner(ctx, r.obj);
      else if (r.type === 'ally') this.drawProtectedAlly(ctx, r.obj);
      else if (r.type === 'hobbit') this.drawHobbitNpc(ctx, r.obj, state);
      else if (r.type === 'player') this.drawPlayer(ctx, r.obj, ringActive);
      else if (r.type === 'enemy') this.drawEnemy(ctx, r.obj, state.bossShared);
    }

    // Dramatic Sauron One Ring Casting / Inscription Circle in world space!
    if (state.sauronRingAnim) {
      this.drawSauronRingWorldVFX(ctx, state.sauronRingAnim);
    }

    // Room Cleared & Joyful Boss Achievement World-Space Celebration VFX!
    if (state.celebration) {
      this.drawCelebrationWorldVFX(ctx, state);
    }

    this.drawSlashArcs(ctx, vfx.slashArcs);
    for (const proj of projectiles) this.drawProjectile(ctx, proj);
    this.drawLightning(ctx, vfx.lightningBolts);
    this.drawParticles(ctx, vfx.particles);

    // Painterly Hades additive bloom lighting pass for braziers, hub stations, lava & magic!
    this.drawAtmosphericBloom(ctx, state, biome);

    this.drawFloatingTexts(ctx, vfx.floatingTexts);

    for (const a of vfx.ambientParticles) {
      ctx.fillStyle = a.color;
      ctx.globalAlpha = a.alpha * (0.65 + 0.35 * Math.sin(this.time * 2 + a.life));
      ctx.beginPath();
      ctx.arc(a.x - bounds.rx * 1.1, a.y - bounds.ry * 1.1, a.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    if (!state.isHub) {
      this.drawOffscreenIndicators(ctx, state);
    }
    this.drawScreenOverlays(ctx, biome, player, ringActive, state);
    if (!state.isHub && !state.isBossRoom && !state.isBonusRoom) {
      this.drawDungeonMinimap(ctx, state);
    }
  }

  drawRivendellValleyBackdrop(ctx, bounds) {
    ctx.save();
    // Shimmering Bruinen river basin & misty waterfalls plunging past Rivendell's cliff terrace!
    const poolGrad = ctx.createRadialGradient(0, 60, 80, 0, 60, bounds.rx * 1.45);
    poolGrad.addColorStop(0, 'rgba(20, 184, 166, 0.22)');
    poolGrad.addColorStop(0.6, 'rgba(14, 116, 144, 0.14)');
    poolGrad.addColorStop(1, 'rgba(6, 16, 26, 0)');
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(0, 40, bounds.rx * 1.45, bounds.ry * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Twin cascading turquoise waterfalls behind the north-west and north-east Elven cliffs
    const falls = [
      { x: -460, y: -bounds.ry - 210, w: 72, h: 250 },
      { x: 460, y: -bounds.ry - 210, w: 72, h: 250 },
    ];
    for (const f of falls) {
      const wg = ctx.createLinearGradient(f.x, f.y, f.x, f.y + f.h);
      wg.addColorStop(0, 'rgba(186, 230, 253, 0.72)');
      wg.addColorStop(0.5, 'rgba(45, 212, 191, 0.52)');
      wg.addColorStop(1, 'rgba(20, 184, 166, 0.05)');
      ctx.fillStyle = wg;
      ctx.fillRect(f.x - f.w * 0.5, f.y, f.w, f.h);

      // Animated falling water streaks
      ctx.strokeStyle = 'rgba(240, 253, 250, 0.65)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        const sx = f.x - f.w * 0.34 + i * (f.w * 0.22);
        const offset = ((this.time * 130 + i * 55) % f.h);
        ctx.beginPath();
        ctx.moveTo(sx, f.y + offset);
        ctx.lineTo(sx, f.y + Math.min(f.h, offset + 42));
        ctx.stroke();
      }
      // Misty splash plume
      const mistPulse = 0.75 + 0.25 * Math.sin(this.time * 4 + f.x);
      ctx.fillStyle = `rgba(204, 251, 241, ${0.26 * mistPulse})`;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + f.h - 28, f.w * 0.9, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle Elven cliff archways flanking the terrace
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-460, -bounds.ry - 60, 62, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(460, -bounds.ry - 60, 62, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawAtmosphericBloom(ctx, state, biome) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pal = biome.palette;

    // Warm flickering bloom around every brazier
    for (const b of state.braziers || []) {
      const fl = 0.88 + 0.12 * Math.sin(this.time * 11 + b.x);
      const grad = ctx.createRadialGradient(b.x, b.y - 26, 4, b.x, b.y - 26, 118 * fl);
      grad.addColorStop(0, pal.brazierColor + '38');
      grad.addColorStop(0.45, pal.brazierColor + '16');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.x, b.y - 26, 118 * fl, 0, Math.PI * 2);
      ctx.fill();
    }

    // Radiant light blooms on Rivendell interactive stations
    if (state.hubStations) {
      for (const st of state.hubStations) {
        const pulse = st.near ? 1.18 : 0.9 + 0.1 * Math.sin(this.time * 3.5 + st.x);
        const rad = (st.id === 'embark' ? 145 : 95) * pulse;
        const grad = ctx.createRadialGradient(st.x, st.y - 18, 5, st.x, st.y - 18, rad);
        grad.addColorStop(0, st.color + (st.near ? '44' : '24'));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(st.x, st.y - 18, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Molten lava ambient glow
    for (const h of state.hazards || []) {
      if (h.type === 'lava_pool') {
        const grad = ctx.createRadialGradient(h.x, h.y, 8, h.x, h.y, Math.max(h.rx, h.ry) * 1.45);
        grad.addColorStop(0, 'rgba(255, 110, 30, 0.24)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, h.rx * 1.45, h.ry * 1.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawArenaBase(ctx, biome, state, bounds = ARENA) {
    const pal = biome.palette;
    const poly = getArenaPolygon(1, bounds);

    ctx.save();
    // Deep carved cliff/foundation facade beneath the isometric platform
    ctx.beginPath();
    poly.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y + 48) : ctx.lineTo(pt.x, pt.y + 48)));
    ctx.closePath();
    ctx.fillStyle = pal.wallSide;
    ctx.fill();
    ctx.strokeStyle = '#07060a';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Subtle vertical stone ribs on front platform lip
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 3; i <= 5; i++) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % poly.length];
      for (let t = 0.2; t <= 0.85; t += 0.2) {
        const rx = p1.x + (p2.x - p1.x) * t;
        const ry = p1.y + (p2.y - p1.y) * t;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx, ry + 46);
        ctx.stroke();
      }
    }

    ctx.beginPath();
    poly.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.closePath();
    ctx.fillStyle = pal.floorB;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Frustum-culled painterly beveled isometric flagstones so massive 3240x2160 dungeons render at 60fps!
    const tileW = 84;
    const tileH = 48;
    const halfViewW = (this.width * 0.5) / this.camera.zoom + 150;
    const halfViewH = (this.height * 0.5) / this.camera.zoom + 150;
    const minX = Math.max(-bounds.rx - 90, this.camera.x - halfViewW);
    const maxX = Math.min(bounds.rx + 90, this.camera.x + halfViewW);
    const minY = Math.max(-bounds.ry - 90, this.camera.y - halfViewH);
    const maxY = Math.min(bounds.ry + 90, this.camera.y + halfViewH);
    const minCol = Math.floor(minX / tileW + minY / tileH) - 2;
    const maxCol = Math.ceil(maxX / tileW + maxY / tileH) + 2;
    const minRow = Math.floor(minY / tileH - maxX / tileW) - 2;
    const maxRow = Math.ceil(maxY / tileH - minX / tileW) + 2;

    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const cx = (col - row) * (tileW * 0.5);
        const cy = (col + row) * (tileH * 0.5);
        if (cx < minX || cx > maxX || cy < minY || cy > maxY) continue;

        const hash = Math.abs((col * 73 + row * 137) % 11);
        ctx.fillStyle = (col + row) % 2 === 0 ? pal.floorA : pal.floorB;
        ctx.beginPath();
        ctx.moveTo(cx, cy - tileH * 0.5);
        ctx.lineTo(cx + tileW * 0.5, cy);
        ctx.lineTo(cx, cy + tileH * 0.5);
        ctx.lineTo(cx - tileW * 0.5, cy);
        ctx.closePath();
        ctx.fill();

        // Subtle stone variation tint
        if (hash < 3) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
          ctx.fill();
        } else if (hash > 8) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
          ctx.fill();
        }

        // Top-left bevel highlight (Hades painterly depth!)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - tileW * 0.48, cy);
        ctx.lineTo(cx, cy - tileH * 0.48);
        ctx.lineTo(cx + tileW * 0.48, cy);
        ctx.stroke();

        // Crisp grout seam
        ctx.strokeStyle = pal.floorStroke;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx, cy - tileH * 0.5);
        ctx.lineTo(cx + tileW * 0.5, cy);
        ctx.lineTo(cx, cy + tileH * 0.5);
        ctx.lineTo(cx - tileW * 0.5, cy);
        ctx.closePath();
        ctx.stroke();
      }
    }

    // Soft painterly ambient lighting pool across center of floor
    const floorGlow = ctx.createRadialGradient(0, -40, 40, 0, 0, bounds.rx * 0.82);
    floorGlow.addColorStop(0, pal.ambientLight || 'rgba(255,255,255,0.06)');
    floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0.24)');
    ctx.fillStyle = floorGlow;
    ctx.fillRect(-bounds.rx - 20, -bounds.ry - 20, bounds.rx * 2 + 40, bounds.ry * 2 + 40);

    const pattern = state.isHub
      ? 'rivendell_mosaic'
      : (state.layout && state.layout.floorPattern) ||
        (biome.id === 'isengard' ? 'forge_grates' : biome.id === 'mordor' ? 'mordor_eye' : 'arnor_star');

    ctx.save();
    ctx.globalAlpha = state.isHub ? 0.42 : 0.3;
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 3;

    if (pattern === 'rivendell_mosaic') {
      // Ornate gilded Elven Sun & Star courtyard medallion + radial marble walkways!
      ctx.fillStyle = 'rgba(212, 175, 55, 0.08)';
      ctx.beginPath();
      ctx.ellipse(0, 20, 175, 102, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 20, 110, 64, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Walkways connecting central star to each station & the North Gate
      const spokes = [
        [0, -bounds.ry + 30],
        [-360, -40],
        [360, -40],
        [-330, 210],
        [330, 210],
        [0, 270],
      ];
      ctx.lineWidth = 2.4;
      for (const [tx, ty] of spokes) {
        ctx.beginPath();
        ctx.moveTo(0, 20);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
      // 8-point Star of Eärendil in center
      ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const rad = i % 2 === 0 ? 58 : 22;
        const sx = Math.cos(ang) * rad;
        const sy = 20 + Math.sin(ang) * rad * 0.58;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pattern === 'cobble_road') {
      ctx.fillStyle = 'rgba(130, 145, 165, 0.14)';
      ctx.beginPath();
      ctx.moveTo(-110, -bounds.ry);
      ctx.lineTo(110, -bounds.ry);
      ctx.lineTo(155, bounds.ry);
      ctx.lineTo(-155, bounds.ry);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pattern === 'volcanic_causeway') {
      ctx.fillStyle = 'rgba(255, 65, 20, 0.2)';
      ctx.fillRect(-195, -bounds.ry, 12, bounds.ry * 2);
      ctx.fillRect(183, -bounds.ry, 12, bounds.ry * 2);
      ctx.strokeStyle = '#ff491c';
      ctx.strokeRect(-183, -bounds.ry, 366, bounds.ry * 2);
    } else if (pattern === 'barrow_runes') {
      ctx.strokeStyle = '#5eead4';
      ctx.beginPath();
      ctx.ellipse(0, 0, 195, 115, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 118, 68, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 118, Math.sin(ang) * 68);
        ctx.lineTo(Math.cos(ang) * 195, Math.sin(ang) * 115);
        ctx.stroke();
      }
    } else if (pattern === 'iron_plates') {
      ctx.strokeStyle = '#94a3b8';
      ctx.strokeRect(-260, -155, 520, 310);
      ctx.strokeRect(-130, -80, 260, 160);
      ctx.beginPath();
      ctx.moveTo(-260, 0);
      ctx.lineTo(260, 0);
      ctx.moveTo(0, -155);
      ctx.lineTo(0, 155);
      ctx.stroke();
    } else if (pattern === 'forge_grates') {
      ctx.beginPath();
      ctx.ellipse(0, 0, 140, 82, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ff6a1a';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 85, Math.sin(ang) * 50);
        ctx.lineTo(Math.cos(ang) * 280, Math.sin(ang) * 165);
        ctx.stroke();
      }
    } else if (pattern === 'mordor_eye') {
      ctx.strokeStyle = '#ff3b14';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 150, 88, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 70, 20, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, 140, 82, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 96, 56, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * 135, Math.sin(ang) * 78);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Inner floor drop shadow cast by north walls
    const wallShadow = ctx.createLinearGradient(0, -bounds.ry, 0, -bounds.ry + 68);
    wallShadow.addColorStop(0, 'rgba(4, 4, 10, 0.58)');
    wallShadow.addColorStop(1, 'rgba(4, 4, 10, 0)');
    ctx.fillStyle = wallShadow;
    ctx.fillRect(-bounds.rx, -bounds.ry, bounds.rx * 2, 72);

    ctx.restore();

    // Outer gold/stone parapet trim
    ctx.beginPath();
    poly.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.closePath();
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Ornate North Back Walls with stone pilasters & glowing sconces
    const backWallIndices = [
      [7, 0],
      [0, 1],
      [1, 2],
    ];
    for (const [i1, i2] of backWallIndices) {
      const p1 = poly[i1];
      const p2 = poly[i2];
      const wallH = state.isHub ? 70 : 66;
      const wg = ctx.createLinearGradient(p1.x, p1.y - wallH, p1.x, p1.y);
      wg.addColorStop(0, pal.wallTop);
      wg.addColorStop(1, pal.wallSide);

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p2.x, p2.y - wallH);
      ctx.lineTo(p1.x, p1.y - wallH);
      ctx.closePath();
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = '#0c0b10';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Carved stone pilasters & Elven arches / sconces along the wall
      const segs = 4;
      for (let sIdx = 1; sIdx < segs; sIdx++) {
        const t = sIdx / segs;
        const wx = p1.x + (p2.x - p1.x) * t;
        const wy = p1.y + (p2.y - p1.y) * t;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(wx - 7, wy - wallH + 4, 14, wallH - 6);
        ctx.strokeStyle = pal.trim;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(wx - 6, wy - wallH + 5, 12, wallH - 10);

        if (sIdx % 2 === 1) {
          // Wall sconce flame
          const scFl = 0.85 + 0.15 * Math.sin(this.time * 12 + wx);
          ctx.fillStyle = pal.brazierColor;
          ctx.beginPath();
          ctx.arc(wx, wy - wallH * 0.56, 4.5 * scFl, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(wx, wy - wallH * 0.56, 2.2 * scFl, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y - wallH);
      ctx.lineTo(p2.x, p2.y - wallH);
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    if (biome.id === 'mordor' && state.isBossRoom) {
      const pulse = 0.85 + 0.15 * Math.sin(this.time * 3.5);
      const ey = -bounds.ry - 95;
      const grad = ctx.createRadialGradient(0, ey, 6, 0, ey, 95 * pulse);
      grad.addColorStop(0, 'rgba(255, 220, 80, 0.95)');
      grad.addColorStop(0.35, 'rgba(255, 80, 15, 0.72)');
      grad.addColorStop(1, 'rgba(255, 30, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, ey, 95 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff9d1c';
      ctx.beginPath();
      ctx.ellipse(0, ey, 36, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      const trackX = Math.max(-12, Math.min(12, state.player.x * 0.025));
      ctx.fillStyle = '#120406';
      ctx.beginPath();
      ctx.ellipse(trackX, ey, 6, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawDoors(ctx, doors, state) {
    for (const d of doors) {
      ctx.save();
      ctx.translate(d.x, d.y);

      const isOpen = state.roomCleared;
      const pulse = 0.78 + 0.22 * Math.sin(this.time * 4.5);

      ctx.fillStyle = '#16151c';
      ctx.strokeStyle = isOpen ? d.color : '#4b4a54';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-34, -64, 68, 66, [28, 28, 4, 4]);
      ctx.fill();
      ctx.stroke();

      if (isOpen) {
        const grad = ctx.createRadialGradient(0, -28, 4, 0, -28, 36);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.45, d.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.75 * pulse;
        ctx.beginPath();
        ctx.roundRect(-28, -58, 56, 58, [24, 24, 2, 2]);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.strokeStyle = '#3a3942';
        ctx.lineWidth = 4;
        for (let bx = -16; bx <= 16; bx += 16) {
          ctx.beginPath();
          ctx.moveTo(bx, -58);
          ctx.lineTo(bx, -2);
          ctx.stroke();
        }
      }

      const bob = Math.sin(this.time * 3 + d.x) * 4;
      ctx.translate(0, -84 + bob);
      ctx.fillStyle = 'rgba(12, 11, 18, 0.88)';
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = d.color;
      ctx.font = 'bold 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.icon, 0, 1);

      ctx.font = '600 12px "Segoe UI", sans-serif';
      ctx.fillStyle = isOpen ? '#f8fafc' : '#94a3b8';
      ctx.fillText(d.label, 0, -28);

      if (isOpen && d.hovered) {
        const sc = getControlScheme(state.inputMode);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 13px "Segoe UI", sans-serif';
        ctx.fillText(`[${sc.interact}] Enter`, 0, 34);
      }

      ctx.restore();
    }
  }

  drawDecorFloor(ctx, decor) {
    if (!decor) return;
    for (const d of decor) {
      if (d.type === 'banner') continue;
      ctx.save();
      ctx.translate(d.x, d.y);
      if (d.type === 'rune_circle') {
        const pulse = 0.45 + 0.2 * Math.sin(this.time * 3);
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = d.color || '#5eead4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 32, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, 34, 20, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (d.type === 'cracks') {
        ctx.strokeStyle = 'rgba(6, 6, 10, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-22, -8);
        ctx.lineTo(-4, 2);
        ctx.lineTo(14, -6);
        ctx.moveTo(-4, 2);
        ctx.lineTo(8, 16);
        ctx.stroke();
      } else if (d.type === 'rubble') {
        ctx.fillStyle = '#333b4a';
        ctx.strokeStyle = '#09090d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-8, 2, 10, 6, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(8, -4, 7, 4.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (d.type === 'bones') {
        ctx.fillStyle = '#cbd5e1';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(-6, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(2, -4);
        ctx.lineTo(14, 5);
        ctx.moveTo(12, -5);
        ctx.lineTo(3, 4);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawHazards(ctx, hazards) {
    if (!hazards) return;
    for (const h of hazards) {
      ctx.save();
      ctx.translate(h.x, h.y);
      const pulse = 0.84 + 0.16 * Math.sin(this.time * 4.5 + h.x);

      if (h.type === 'lava_pool') {
        // Sunken dark basalt rim
        ctx.fillStyle = '#140808';
        ctx.beginPath();
        ctx.ellipse(0, 0, h.rx + 5, h.ry + 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Blazing molten lava fill
        const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, Math.max(h.rx, h.ry));
        grad.addColorStop(0, '#ffe066');
        grad.addColorStop(0.45, '#ff6b1a');
        grad.addColorStop(0.85, '#c22510');
        grad.addColorStop(1, '#59110a');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, h.rx, h.ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Animated lava bubbles
        ctx.fillStyle = '#fff3b0';
        for (let i = 0; i < 3; i++) {
          const bPhase = (this.time * 1.4 + i * 0.9 + h.x * 0.01) % 1;
          const bx = Math.sin(i * 2.4 + h.x) * h.rx * 0.52;
          const by = Math.cos(i * 1.9 + h.y) * h.ry * 0.45;
          ctx.globalAlpha = 1 - bPhase;
          ctx.beginPath();
          ctx.arc(bx, by, 2 + bPhase * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (h.type === 'frost_mist' || h.type === 'morgul_curse') {
        const col = h.type === 'frost_mist' ? '#38bdf8' : '#14b8a6';
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, Math.max(h.rx, h.ry));
        grad.addColorStop(0, col + '88');
        grad.addColorStop(0.7, col + '33');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, h.rx * pulse, h.ry * pulse, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col + 'aa';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.ellipse(0, 0, h.rx, h.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (h.type === 'spike_grate') {
        ctx.fillStyle = '#181a24';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, h.rx, h.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Steel spikes
        ctx.fillStyle = '#cbd5e1';
        for (let sx = -h.rx * 0.55; sx <= h.rx * 0.55; sx += 24) {
          for (let sy = -h.ry * 0.4; sy <= h.ry * 0.4; sy += 20) {
            ctx.beginPath();
            ctx.moveTo(sx - 4, sy + 4);
            ctx.lineTo(sx, sy - 9);
            ctx.lineTo(sx + 4, sy + 4);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }
  }

  drawBarrel(ctx, bar) {
    ctx.save();
    ctx.translate(bar.x, bar.y);
    const pulse = 0.78 + 0.22 * Math.sin(this.time * 7 + bar.x);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (bar.type === 'magma_crystal') {
      // Glowing volcanic crystal cluster (hit to detonate!)
      const g = ctx.createRadialGradient(0, -16, 3, 0, -16, 30);
      g.addColorStop(0, `rgba(255, 120, 40, ${0.55 * pulse})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -16, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bar.hitFlash > 0 ? '#ffffff' : '#ff4d1c';
      ctx.strokeStyle = '#0a080c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -38);
      ctx.lineTo(12, -14);
      ctx.lineTo(7, 4);
      ctx.lineTo(-7, 4);
      ctx.lineTo(-12, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.lineTo(5, -14);
      ctx.lineTo(0, -4);
      ctx.lineTo(-5, -14);
      ctx.closePath();
      ctx.fill();
    } else {
      // Explosive Powder Keg / Oil Barrel
      ctx.fillStyle = bar.hitFlash > 0 ? '#ffffff' : bar.type === 'powder_keg' ? '#4a2c22' : '#6b4226';
      ctx.strokeStyle = '#09090d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-13, -28, 26, 30, 6);
      ctx.fill();
      ctx.stroke();

      // Iron barrel bands
      ctx.fillStyle = '#334155';
      ctx.fillRect(-13, -22, 26, 3.5);
      ctx.fillRect(-13, -8, 26, 3.5);

      // Fiery explosive rune emblem
      ctx.fillStyle = '#ff6a1a';
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(0, -15, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  drawBanner(ctx, dec) {
    ctx.save();
    ctx.translate(dec.x, dec.y);
    const wave = Math.sin(this.time * 4.5 + dec.x) * 4;

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pole
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, -76);
    ctx.stroke();

    // Crossbar
    ctx.beginPath();
    ctx.moveTo(-14, -68);
    ctx.lineTo(14, -68);
    ctx.stroke();

    // Cloth pennant
    ctx.fillStyle = '#181822';
    ctx.strokeStyle = dec.color || '#f4d06f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -66);
    ctx.lineTo(12, -66);
    ctx.lineTo(12 + wave * 0.5, -26);
    ctx.lineTo(wave, -16);
    ctx.lineTo(-12 + wave * 0.5, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Emblem dot
    ctx.fillStyle = dec.color || '#f4d06f';
    ctx.beginPath();
    ctx.arc(wave * 0.25, -46, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawPillar(ctx, p, biome) {
    const pal = biome.palette;
    const style = p.style || 'column';
    ctx.save();
    ctx.translate(p.x, p.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.ellipse(8, 8, p.radius * 1.18, p.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 2.5;
    const h = p.height || 66;

    if (style === 'obsidian_spire') {
      // Jagged volcanic Orthanc/Mordor spire
      ctx.fillStyle = '#1a1721';
      ctx.beginPath();
      ctx.moveTo(-p.radius * 0.9, 4);
      ctx.lineTo(-p.radius * 0.55, -h * 0.72);
      ctx.lineTo(0, -h - 14);
      ctx.lineTo(p.radius * 0.65, -h * 0.65);
      ctx.lineTo(p.radius * 0.9, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing magma crack
      ctx.strokeStyle = '#ff6a1a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2, -h * 0.7);
      ctx.lineTo(4, -h * 0.35);
      ctx.lineTo(-3, -6);
      ctx.stroke();
    } else if (style === 'barricade') {
      // Spiked wooden & iron Uruk-hai siege barricade
      ctx.fillStyle = '#523420';
      ctx.beginPath();
      ctx.roundRect(-p.radius, -h * 0.75, p.radius * 2, h * 0.8, 5);
      ctx.fill();
      ctx.stroke();
      // Sharp iron spikes projecting up
      ctx.fillStyle = '#94a3b8';
      for (let sx = -p.radius + 7; sx <= p.radius - 7; sx += 12) {
        ctx.beginPath();
        ctx.moveTo(sx - 4, -h * 0.72);
        ctx.lineTo(sx, -h - 8);
        ctx.lineTo(sx + 4, -h * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (style === 'statue') {
      // Ancient hooded King of Arnor/Gondor statue on plinth
      ctx.fillStyle = pal.wallSide;
      ctx.beginPath();
      ctx.roundRect(-p.radius * 0.9, -20, p.radius * 1.8, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.wallTop;
      ctx.beginPath();
      ctx.moveTo(-p.radius * 0.6, -20);
      ctx.lineTo(p.radius * 0.6, -20);
      ctx.lineTo(p.radius * 0.45, -h);
      ctx.lineTo(-p.radius * 0.45, -h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Statue head/hood
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.arc(0, -h - 10, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (style === 'megalith') {
      // Standing carved Barrow-downs monolith with glowing teal rune
      ctx.fillStyle = '#2d3748';
      ctx.beginPath();
      ctx.moveTo(-p.radius * 0.75, 4);
      ctx.lineTo(-p.radius * 0.65, -h);
      ctx.lineTo(p.radius * 0.2, -h - 10);
      ctx.lineTo(p.radius * 0.8, -h * 0.85);
      ctx.lineTo(p.radius * 0.75, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.72);
      ctx.lineTo(0, -h * 0.25);
      ctx.moveTo(-6, -h * 0.55);
      ctx.lineTo(6, -h * 0.42);
      ctx.stroke();
    } else if (style === 'sarcophagus' || style === 'ruin_wall') {
      ctx.fillStyle = pal.wallTop;
      ctx.beginPath();
      ctx.roundRect(-p.radius * 1.05, -h, p.radius * 2.1, h + 4, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-p.radius * 0.95, -h, p.radius * 1.9, 8);
    } else {
      // Classic Watchtower column
      ctx.fillStyle = pal.wallSide;
      ctx.beginPath();
      ctx.ellipse(0, 4, p.radius, p.radius * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.wallTop;
      ctx.beginPath();
      ctx.rect(-p.radius * 0.82, -h, p.radius * 1.64, h + 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, -h, p.radius * 0.82, h + 2);

      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.ellipse(0, -h, p.radius * 0.92, p.radius * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  drawBrazier(ctx, b, biome) {
    const pal = biome.palette;
    const flicker = 0.86 + 0.14 * Math.sin(this.time * 12 + b.x);
    ctx.save();
    ctx.translate(b.x, b.y);

    const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 95 * flicker);
    grad.addColorStop(0, pal.brazierColor + '55');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 95 * flicker, 56 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1f2029';
    ctx.strokeStyle = '#08080c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-10, -26, 20, 26, 4);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, -26, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.brazierColor;
    ctx.beginPath();
    ctx.moveTo(-10, -27);
    ctx.quadraticCurveTo(0, -56 * flicker, 10, -27);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff0a8';
    ctx.beginPath();
    ctx.moveTo(-5, -27);
    ctx.quadraticCurveTo(0, -44 * flicker, 5, -27);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  drawDungeonWall(ctx, w, biome) {
    const pal = biome.palette;
    const hw = w.w * 0.5;
    const hh = w.h * 0.5;
    const x0 = w.x - hw;
    const y0 = w.y - hh;
    const wallH = w.height || 78;
    const style = w.style || 'ruin';

    ctx.save();

    if (style === 'chasm') {
      // Deep smoking abyssal chasm flanked by basalt parapet ledges (Bridge of Khazad-dûm / Barad-dûr!)
      ctx.fillStyle = '#050408';
      ctx.strokeStyle = '#09090d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x0, y0, w.w, w.h, 8);
      ctx.fill();
      ctx.stroke();

      // Deep fiery abyssal glow inside chasm
      const cg = ctx.createRadialGradient(w.x, w.y, 10, w.x, w.y, Math.max(hw, hh));
      cg.addColorStop(0, 'rgba(255, 78, 22, 0.34)');
      cg.addColorStop(0.6, 'rgba(120, 24, 14, 0.2)');
      cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(x0 + 6, y0 + 6, w.w - 12, w.h - 12);

      // Jagged rim edge highlight
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 2.6;
      ctx.strokeRect(x0 + 2, y0 + 2, w.w - 4, w.h - 4);
      ctx.restore();
      return;
    }

    // Soft cast drop shadow on dungeon floor south of the wall (skip on upper vertical slices)
    if (!w.isSlice || w.isBottomSlice) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(x0 + 8, y0 + w.h, w.w, 16);
    }

    // Front extruded 2.5D vertical face (only draw front face on non-sliced walls or bottom slice of vertical wall)
    if (!w.isSlice || w.isBottomSlice) {
      const frontGrad = ctx.createLinearGradient(x0, y0 + w.h - wallH, x0, y0 + w.h);
      if (style === 'dwarven') {
        frontGrad.addColorStop(0, '#36414f');
        frontGrad.addColorStop(1, '#1a2029');
      } else if (style === 'obsidian') {
        frontGrad.addColorStop(0, '#2c232d');
        frontGrad.addColorStop(1, '#120e14');
      } else {
        frontGrad.addColorStop(0, pal.wallTop);
        frontGrad.addColorStop(1, pal.wallSide);
      }

      ctx.fillStyle = frontGrad;
      ctx.strokeStyle = '#08080c';
      ctx.lineWidth = 2.6;
      ctx.fillRect(x0, y0 + w.h - wallH, w.w, wallH);
      ctx.strokeRect(x0, y0 + w.h - wallH, w.w, wallH);

      // Carved masonry brick seams / Dwarven Khazad-dûm chevron frieze on front wall
      ctx.strokeStyle = style === 'dwarven' ? 'rgba(212, 175, 55, 0.32)' : style === 'obsidian' ? 'rgba(255, 90, 30, 0.25)' : 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.6;
      const step = 46;
      for (let sx = x0 + step; sx < x0 + w.w - 12; sx += step) {
        ctx.beginPath();
        ctx.moveTo(sx, y0 + w.h - wallH + 4);
        ctx.lineTo(sx, y0 + w.h - 4);
        ctx.stroke();
      }
      if (style === 'dwarven') {
        ctx.beginPath();
        ctx.moveTo(x0 + 4, y0 + w.h - wallH * 0.45);
        ctx.lineTo(x0 + w.w - 4, y0 + w.h - wallH * 0.45);
        ctx.stroke();
      }
    }

    // Top 2.5D roof cap of the dungeon wall
    ctx.fillStyle = style === 'dwarven' ? '#485566' : style === 'obsidian' ? '#3a2d3a' : pal.wallTop;
    ctx.fillRect(x0, y0 - wallH, w.w, w.h);
    ctx.strokeStyle = '#08080c';
    ctx.lineWidth = 2.4;
    if (w.isSlice) {
      // Seamless vertical slice edges (left, right, and top/bottom only on end caps)
      ctx.beginPath();
      ctx.moveTo(x0, y0 - wallH);
      ctx.lineTo(x0, y0 - wallH + w.h);
      ctx.moveTo(x0 + w.w, y0 - wallH);
      ctx.lineTo(x0 + w.w, y0 - wallH + w.h);
      if (w.isTopSlice) {
        ctx.moveTo(x0, y0 - wallH);
        ctx.lineTo(x0 + w.w, y0 - wallH);
      }
      if (w.isBottomSlice) {
        ctx.moveTo(x0, y0 - wallH + w.h);
        ctx.lineTo(x0 + w.w, y0 - wallH + w.h);
      }
      ctx.stroke();
    } else {
      ctx.strokeRect(x0, y0 - wallH, w.w, w.h);
    }

    // Top bevel rim highlight
    ctx.strokeStyle = style === 'dwarven' ? '#c9a14a' : pal.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0 + 2, y0 - wallH + w.h - 2);
    ctx.lineTo(x0 + 2, y0 - wallH + 2);
    if (!w.isSlice || w.isTopSlice) {
      ctx.lineTo(x0 + w.w - 2, y0 - wallH + 2);
    }
    ctx.stroke();

    ctx.restore();
  }

  drawCelebrationWorldVFX(ctx, state) {
    const cel = state.celebration;
    const p = state.player;
    if (!cel || !p) return;
    const progress = 1 - Math.max(0, cel.timer) / Math.max(0.01, cel.maxTimer);
    const fadeIn = Math.min(1, progress * 5);
    const fadeOut = Math.min(1, (1 - progress) * 4.5);
    const alpha = fadeIn * fadeOut;

    ctx.save();
    ctx.translate(p.x, p.y - 16);

    if (cel.type === 'boss_victory') {
      // Joyful, radiant rotating golden sunbeams celebrating the Boss Achievement!
      ctx.globalCompositeOperation = 'lighter';
      const rayCount = 12;
      for (let i = 0; i < rayCount; i++) {
        const ang = this.time * 0.55 + (i / rayCount) * Math.PI * 2;
        const rayLen = 220 + Math.sin(this.time * 4 + i) * 38;
        const grad = ctx.createLinearGradient(0, 0, Math.cos(ang) * rayLen, Math.sin(ang) * rayLen);
        grad.addColorStop(0, `rgba(255, 245, 175, ${0.42 * alpha})`);
        grad.addColorStop(0.55, `rgba(251, 191, 36, ${0.18 * alpha})`);
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang - 0.085) * rayLen, Math.sin(ang - 0.085) * rayLen);
        ctx.lineTo(Math.cos(ang + 0.085) * rayLen, Math.sin(ang + 0.085) * rayLen);
        ctx.closePath();
        ctx.fill();
      }

      // Radiant expanding golden laurel ring & triumphant starlight crown over the hero
      ctx.globalCompositeOperation = 'source-over';
      const haloR = 54 + Math.sin(this.time * 6) * 6;
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.9 * alpha})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 18, haloR, haloR * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 248, 196, ${alpha})`;
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('👑', 0, -64 - Math.sin(this.time * 5) * 5);
    } else {
      // Room Cleared / Mini-Boss Cleared golden pulse halo around the hero
      ctx.globalCompositeOperation = 'lighter';
      const col = cel.type === 'miniboss_clear' ? '251, 191, 36' : '134, 239, 172';
      const glowR = 95 + progress * 45;
      const g = ctx.createRadialGradient(0, 8, 8, 0, 8, glowR);
      g.addColorStop(0, `rgba(${col}, ${0.34 * alpha})`);
      g.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 8, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = `rgba(${col}, ${0.85 * alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 18, 42 + progress * 22, (42 + progress * 22) * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawHiddenProp(ctx, prop, state = null) {
    ctx.save();
    ctx.translate(prop.x, prop.y);
    const glint = 0.55 + 0.45 * Math.sin(this.time * 5 + prop.x * 0.05);
    const flash = prop.hitFlash > 0;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle discovery shimmer only once player explores near it!
    if (prop.discovered) {
      ctx.strokeStyle = prop.near ? '#fde047' : `rgba(253, 224, 71, ${0.35 * glint})`;
      ctx.lineWidth = prop.near ? 2.6 : 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 4, 28, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 2.2;

    if (prop.type === 'cracked_wall') {
      // Cracked loose rubble masonry hiding a cache!
      ctx.fillStyle = flash ? '#ffffff' : '#475569';
      ctx.beginPath();
      ctx.moveTo(-20, 4);
      ctx.lineTo(-16, -24);
      ctx.lineTo(2, -30);
      ctx.lineTo(18, -20);
      ctx.lineTo(20, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Faint amber cracks hinting breakability
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.4 + 0.45 * glint})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(2, -12);
      ctx.lineTo(-5, 0);
      ctx.moveTo(2, -12);
      ctx.lineTo(12, -8);
      ctx.stroke();
    } else if (prop.type === 'dwarven_chest') {
      ctx.fillStyle = flash ? '#ffffff' : '#3b2d23';
      ctx.beginPath();
      ctx.roundRect(-18, -22, 36, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-18, -14, 36, 4);
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(-4, -17, 8, 9);
    } else if (prop.type === 'fallen_pack') {
      ctx.fillStyle = '#5c4028';
      ctx.beginPath();
      ctx.ellipse(0, -8, 16, 11, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2d4d2e';
      ctx.fillRect(-12, -14, 24, 5);
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(-3, -10, 6, 4);
    } else if (prop.type === 'ancient_sarcophagus') {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-20, -24, 40, 26, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-14, -19, 28, 16);
    } else {
      // Hidden supply crate
      ctx.fillStyle = flash ? '#ffffff' : '#6b4226';
      ctx.beginPath();
      ctx.roundRect(-16, -24, 32, 26, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#3f2818';
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(14, 0);
      ctx.moveTo(14, -22);
      ctx.lineTo(-14, 0);
      ctx.stroke();
    }

    if (prop.near) {
      const sc = getControlScheme(state && state.inputMode);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#09090d';
      const prompt = prop.breakable
        ? `[${sc.interact} / Smash] ${prop.label}`
        : `[${sc.interact}] Search ${prop.label}`;
      ctx.strokeText(prompt, 0, -34);
      ctx.fillText(prompt, 0, -34);
    }

    ctx.restore();
  }

  drawTreasure(ctx, tr) {
    const bob = Math.sin(this.time * 4 + tr.x) * 4;
    ctx.save();
    ctx.translate(tr.x, tr.y);

    const col = tr.type === 'lembas_cache' ? '#4ade80' : tr.type === 'mithril_chest' ? '#7dd3fc' : '#fde047';
    const g = ctx.createRadialGradient(0, -10, 4, 0, -10, 38);
    g.addColorStop(0, col + '66');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -10, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 2.2;

    if (tr.type === 'lembas_cache') {
      // Mallorn-leaf wrapped Elven Lembas bundle
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(0, -10, 15, 10, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -14);
      ctx.lineTo(10, -6);
      ctx.stroke();
    } else if (tr.type === 'mithril_chest') {
      // Dwarven Mithril Chest
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-16, -24, 32, 24, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(-16, -15, 32, 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-4, -18, 8, 9);
    } else {
      // Miruvor Shrine Chalice
      ctx.fillStyle = '#e8b954';
      ctx.beginPath();
      ctx.moveTo(-11, -24);
      ctx.lineTo(11, -24);
      ctx.lineTo(6, -10);
      ctx.lineTo(-6, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-3, -10, 6, 10);
      ctx.fillRect(-9, -2, 18, 4);
    }

    ctx.fillStyle = col;
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    const lbl = tr.type === 'lembas_cache' ? 'Lembas (+HP)' : tr.type === 'mithril_chest' ? 'Mithril Chest' : 'Miruvor Shrine';
    ctx.fillText(lbl, 0, -32);
    ctx.restore();
  }

  drawProtectedAlly(ctx, ally) {
    const moving = Math.hypot(ally.vx, ally.vy) > 12;
    const stride = moving ? Math.sin(this.time * 14) * 4 : 0;
    const bob = moving ? Math.abs(Math.sin(this.time * 14)) * 3.5 : Math.sin(this.time * 3.5) * 1.4;
    ctx.save();
    ctx.translate(ally.x, ally.y);
    ctx.scale(1.18, 1.18);

    // Friendly green protection ring
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 5, 25, 14, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bare Hobbit feet / trousers striding
    ctx.fillStyle = '#c89b72';
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-5 + stride * 0.4, 3, 4.5, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(5 - stride * 0.4, 3, 4.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(0, -bob);

    // Elven hooded cloak behind
    ctx.fillStyle = '#36523b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -24);
    ctx.lineTo(10, -24);
    ctx.lineTo(14, 1);
    ctx.lineTo(-14, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shire waistcoat & shirt
    ctx.fillStyle = ally.hitFlash > 0 ? '#ffffff' : ally.color;
    ctx.beginPath();
    ctx.roundRect(-8, -23, 16, 19, 5);
    ctx.fill();
    ctx.stroke();

    // Arms & Sting (Frodo) or Cast-Iron Pan (Sam)
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -19);
    ctx.lineTo(-13, -11);
    ctx.moveTo(8, -19);
    ctx.lineTo(14, -12);
    ctx.stroke();
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    const swing = ally.attackAnim > 0 ? Math.sin((ally.attackAnim / 0.26) * Math.PI) * 10 : 0;
    if (ally.id === 'frodo') {
      // Glowing blue Elven blade Sting!
      ctx.strokeStyle = ally.attackAnim > 0 ? '#bae6fd' : '#7dd3fc';
      ctx.lineWidth = ally.attackAnim > 0 ? 4.2 : 2.8;
      ctx.beginPath();
      ctx.moveTo(14, -12);
      ctx.lineTo(25 + swing, -20 - swing * 0.4);
      ctx.stroke();
    } else {
      // Sam's trusty cast-iron pan!
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = ally.attackAnim > 0 ? '#fde047' : '#09090d';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(20 + swing, -16 - swing * 0.3, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head, curly hair & expressive eyes
    ctx.fillStyle = '#f0c9a5';
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(0, -30, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ally.hair;
    for (let cx = -7; cx <= 7; cx += 4.2) {
      ctx.beginPath();
      ctx.arc(cx, -36 + Math.abs(cx) * 0.25, 4.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#111827';
    ctx.fillRect(-3.5, -31, 2, 2);
    ctx.fillRect(1.5, -31, 2, 2);

    // Name & Green HP Bar
    const bw = 46;
    ctx.fillStyle = 'rgba(8, 10, 14, 0.88)';
    ctx.fillRect(-bw / 2 - 1, -52, bw + 2, 7);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-bw / 2, -51, bw * Math.max(0, ally.hp / ally.maxHp), 5);

    ctx.fillStyle = '#bbf7d0';
    ctx.font = 'bold 11.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🛡 ${ally.name}`, 0, -58);

    ctx.restore();
  }

  drawSauronRingWorldVFX(ctx, anim) {
    ctx.save();
    ctx.translate(anim.x, anim.y);

    if (anim.stage === 'casting') {
      const p = 1 - anim.timer / anim.maxTimer;
      // Blazing vertical golden pillar of the One Ring
      const pillarW = 75 * (1 - p * 0.35);
      const pg = ctx.createLinearGradient(0, -280, 0, 20);
      pg.addColorStop(0, 'rgba(251, 191, 36, 0)');
      pg.addColorStop(0.5, 'rgba(255, 165, 30, 0.45)');
      pg.addColorStop(1, 'rgba(255, 80, 20, 0.72)');
      ctx.fillStyle = pg;
      ctx.fillRect(-pillarW * 0.5, -280, pillarW, 300);

      // Giant rotating Golden Ring Inscription Halo around Sauron!
      const rad = 55 + p * 145;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, -20, rad, rad * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ff6a1a';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.ellipse(0, -20, rad * 0.76, rad * 0.47, this.time * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbiting fiery Black Speech glyphs
      ctx.fillStyle = '#fff5b8';
      ctx.font = 'bold 18px Georgia, serif';
      ctx.textAlign = 'center';
      const glyphs = ['✦', '◈', 'ᛉ', 'ᚦ', '✦', '◈', 'ᛉ', 'ᚦ'];
      for (let i = 0; i < glyphs.length; i++) {
        const ang = this.time * 3.5 + (i / glyphs.length) * Math.PI * 2;
        ctx.fillText(glyphs[i], Math.cos(ang) * rad * 0.9, -20 + Math.sin(ang) * rad * 0.56);
      }
    } else if (anim.stage === 'ambush') {
      const pulse = 0.7 + 0.3 * Math.sin(this.time * 24);
      ctx.strokeStyle = `rgba(253, 224, 71, ${pulse})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 120, 74, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawOffscreenIndicators(ctx, state) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.52;
    const padX = 48;
    const padY = 54;

    const drawPointer = (wx, wy, color, size = 10) => {
      const sx = (wx - this.camera.x) * this.camera.zoom + cx;
      const sy = (wy - this.camera.y) * this.camera.zoom + cy;
      if (sx > 28 && sx < this.width - 28 && sy > 28 && sy < this.height - 28) return;
      const ang = Math.atan2(sy - cy, sx - cx);
      const ex = Math.max(padX, Math.min(this.width - padX, cx + Math.cos(ang) * (this.width * 0.46)));
      const ey = Math.max(padY, Math.min(this.height - padY, cy + Math.sin(ang) * (this.height * 0.43)));
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(ang);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#09090d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(-size * 0.7, -size * 0.65);
      ctx.lineTo(-size * 0.7, size * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const aliveEnemies = (state.enemies || []).filter((e) => !e.dead && !e.invisible);
    const showAllRemaining = state.isBossRoom || aliveEnemies.length <= 4;
    for (const e of aliveEnemies) {
      if (showAllRemaining || e.alerted || e.isBoss) {
        drawPointer(e.x, e.y, e.isBoss ? '#fde047' : e.isMiniBoss ? '#fb923c' : '#ef4444', e.isBoss ? 13 : e.isMiniBoss ? 11 : 9);
      }
    }
    for (const ally of state.protectedAllies || []) {
      if (!ally.dead) drawPointer(ally.x, ally.y, '#4ade80', 11);
    }
    if (state.roomCleared) {
      for (const d of state.doors || []) {
        drawPointer(d.x, d.y, '#fde047', 12);
      }
    }
  }

  drawHobbitNpc(ctx, npc, state = null) {
    const bob = Math.sin(this.time * 3.5) * 2.2;
    ctx.save();
    ctx.translate(npc.x, npc.y);
    ctx.scale(1.18, 1.18);

    ctx.strokeStyle = npc.color + 'aa';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 20, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hobbit feet
    ctx.fillStyle = '#c89b72';
    ctx.strokeStyle = '#0a090d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-5, 3, 4.5, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(5, 3, 4.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(0, bob);
    // Cloak behind
    ctx.fillStyle = npc.id === 'merry_pippin' ? '#6e4720' : '#2d4d2e';
    ctx.strokeStyle = '#0a090d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-11, -24);
    ctx.lineTo(11, -24);
    ctx.lineTo(15, 2);
    ctx.lineTo(-15, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shire vest & brass buttons
    ctx.fillStyle = npc.id === 'bilbo' ? '#991b1b' : '#4d7c3f';
    ctx.beginPath();
    ctx.roundRect(-8, -23, 16, 19, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-1, -19, 2, 2);
    ctx.fillRect(-1, -13, 2, 2);

    // Arms & traveler walking stick
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -19);
    ctx.lineTo(-13, -11);
    ctx.moveTo(8, -19);
    ctx.lineTo(13, -12);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(15, 4);
    ctx.lineTo(17, -34);
    ctx.stroke();

    // Head + curly Hobbit hair
    ctx.fillStyle = '#f0c9a5';
    ctx.strokeStyle = '#0a090d';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(0, -30, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = npc.id === 'bilbo' ? '#d4d8de' : '#5e3b20';
    for (let cx = -7; cx <= 7; cx += 4.2) {
      ctx.beginPath();
      ctx.arc(cx, -36 + Math.abs(cx) * 0.25, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#111827';
    ctx.fillRect(-3.5, -31, 2, 2);
    ctx.fillRect(1.5, -31, 2, 2);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(npc.name, 0, -52);
    if (!npc.used) {
      const sc = getControlScheme(state && state.inputMode);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.fillText(npc.near ? `[${sc.interact}] Speak` : '★', 0, -68);
    }

    ctx.restore();
  }

  drawMallornTree(ctx, tree) {
    const sway = Math.sin(this.time * 1.8 + tree.x * 0.02) * 4.5;
    const scale = tree.scale || 1;
    ctx.save();
    ctx.translate(tree.x, tree.y);
    ctx.scale(scale, scale);

    // Dappled golden ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(6, 6, 42, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Silvery-white Elven Mallorn bark trunk
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0c0d12';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.quadraticCurveTo(-8, -32, -9, -74);
    ctx.lineTo(9, -74);
    ctx.quadraticCurveTo(8, -32, 12, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Trunk bark shading
    ctx.fillStyle = 'rgba(30, 41, 59, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(9, -72);
    ctx.lineTo(12, 4);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();

    // Layered luminous autumn-gold Mallorn foliage canopy
    const puffs = [
      { x: -24 + sway * 0.6, y: -86, r: 28, col: '#b45309' },
      { x: 24 + sway * 0.6, y: -84, r: 26, col: '#b45309' },
      { x: -12 + sway * 0.8, y: -108, r: 30, col: '#d97706' },
      { x: 16 + sway * 0.8, y: -104, r: 28, col: '#d97706' },
      { x: 0 + sway, y: -116, r: 32, col: '#f59e0b' },
      { x: -6 + sway, y: -122, r: 20, col: '#fde047' },
    ];
    for (const p of puffs) {
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(12, 11, 16, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    ctx.restore();
  }

  drawHubStation(ctx, st, state) {
    const pulse = 0.82 + 0.18 * Math.sin(this.time * 3.8 + st.x * 0.01);
    const hoverScale = st.near ? 1.07 : 1.0;

    ctx.save();
    ctx.translate(st.x, st.y);

    // Glowing interactive floor circle
    ctx.strokeStyle = st.near ? '#fde047' : st.color + '88';
    ctx.lineWidth = st.near ? 3.5 : 2;
    ctx.beginPath();
    ctx.ellipse(0, 6, st.id === 'embark' ? 74 : 52, st.id === 'embark' ? 38 : 30, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (st.near) {
      ctx.fillStyle = st.color + '22';
      ctx.fill();
    }

    ctx.save();
    ctx.scale(hoverScale, hoverScale);
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 2.4;

    if (st.id === 'embark') {
      // Grand Radiant Northern Gate of Rivendell leading out to Amon Hen & Mordor!
      const wg = ctx.createRadialGradient(0, -48, 8, 0, -48, 72);
      wg.addColorStop(0, '#fffbeb');
      wg.addColorStop(0.45, '#f59e0b');
      wg.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = wg;
      ctx.globalAlpha = 0.72 * pulse;
      ctx.beginPath();
      ctx.roundRect(-48, -108, 96, 110, [48, 48, 4, 4]);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Carved ivory-gold Elven arch pillars
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-62, -118, 124, 122, [60, 60, 4, 4]);
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.fillRect(-66, -108, 18, 112);
      ctx.fillRect(48, -108, 18, 112);
      ctx.strokeRect(-66, -108, 18, 112);
      ctx.strokeRect(48, -108, 18, 112);

      // Golden keystone Star of Elrond
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -118, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (st.id === 'heroes') {
      // Fellowship Council Dais — Elrond's circular marble stone table with companion cloaks!
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(0, 2, 48, 27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(0, -8, 42, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden council plinth in center
      ctx.fillStyle = '#d4af37';
      ctx.beginPath();
      ctx.roundRect(-14, -34, 28, 26, 4);
      ctx.fill();
      ctx.stroke();

      // Waiting Fellowship banners / emblems around the dais
      const seats = [
        { x: -30, y: -14, col: '#2f5a3e' },
        { x: 30, y: -14, col: '#7c2d23' },
        { x: 0, y: -32, col: '#3b82f6' },
      ];
      for (const s of seats) {
        ctx.fillStyle = s.col;
        ctx.beginPath();
        ctx.arc(s.x, s.y - 12, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (st.id === 'weapons') {
      // Armory of Rivendell — Ornate Elven Weapon Rack with Swords, Bow, Axe & Staff!
      ctx.fillStyle = '#3f2e22';
      ctx.beginPath();
      ctx.roundRect(-42, -56, 84, 58, 6);
      ctx.fill();
      ctx.stroke();
      // Gold horizontal weapon bars
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(-38, -42, 76, 5);
      ctx.fillRect(-38, -18, 76, 5);

      // Mounted Longsword
      ctx.fillStyle = '#e2edf8';
      ctx.fillRect(-28, -64, 5, 48);
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(-34, -22, 17, 4);
      // Mounted Greatbow
      ctx.strokeStyle = '#f5deb3';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(-6, -34, 18, -1.1, 1.1);
      ctx.stroke();
      // Mounted Wizard Staff
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(14, -64);
      ctx.lineTo(14, -8);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(14, -66, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Mounted Dwarven Axe
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(30, -48, 10, -0.8, 0.8);
      ctx.lineTo(26, -48);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#09090d';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (st.id === 'mirror') {
      // Mirror of Galadriel — Silver carved pedestal & glowing starlit water basin!
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(-14, 4);
      ctx.lineTo(-9, -28);
      ctx.lineTo(9, -28);
      ctx.lineTo(14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Carved silver lotus bowl
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(0, -30, 34, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Luminous starlight water inside basin
      const mg = ctx.createRadialGradient(0, -30, 2, 0, -30, 28);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(0.45, '#7dd3fc');
      mg.addColorStop(1, '#0284c7');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(0, -30, 27, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shimmering concentric water ripple
      const rip = (this.time * 0.7) % 1;
      ctx.strokeStyle = `rgba(255, 255, 255, ${1 - rip})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -30, 24 * rip, 11 * rip, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (st.id === 'one_ring') {
      // Pedestal of the One Ring — Dark marble plinth with levitating golden Ring!
      ctx.fillStyle = '#1e2433';
      ctx.beginPath();
      ctx.roundRect(-22, -34, 44, 38, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(-25, -36, 50, 5);

      const unlocked = Boolean(state.oneRingUnlocked);
      const bobR = Math.sin(this.time * 4) * 5;
      if (unlocked) {
        const rg = ctx.createRadialGradient(0, -54 + bobR, 2, 0, -54 + bobR, 26);
        rg.addColorStop(0, 'rgba(253, 224, 71, 0.9)');
        rg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, -54 + bobR, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = unlocked ? '#fde047' : '#64748b';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(0, -54 + bobR, 12, 8, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      if (!unlocked) {
        // Sealed translucent ward dome before Sauron is defeated
        ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -48, 22, Math.PI, Math.PI * 2);
        ctx.lineTo(22, -36);
        ctx.lineTo(-22, -36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (st.id === 'codex') {
      // Elrond's Chronicle Lectern — Carved gold stand holding the Red Book of Westmarch!
      ctx.fillStyle = '#5c3b20';
      ctx.beginPath();
      ctx.roundRect(-8, -32, 16, 36, 3);
      ctx.fill();
      ctx.stroke();
      // Open crimson-and-parchment Red Book
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.roundRect(-24, -48, 48, 22, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-20, -45, 18, 16);
      ctx.fillRect(2, -45, 18, 16);
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-20, -45, 18, 16);
      ctx.strokeRect(2, -45, 18, 16);
    }
    ctx.restore();

    // Floating Station Crest & Label
    const floatY = (st.id === 'embark' ? -136 : -78) + Math.sin(this.time * 3.2 + st.x) * 3.5;
    ctx.fillStyle = 'rgba(10, 12, 20, 0.88)';
    ctx.strokeStyle = st.near ? '#fde047' : st.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-78, floatY - 14, 156, 26, 13);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = st.near ? '#fde047' : '#f8fafc';
    ctx.font = 'bold 12px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${st.icon} ${st.label}`, 0, floatY - 1);

    if (st.near) {
      const sc = getControlScheme(state && state.inputMode);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#09090d';
      ctx.strokeText(`[${sc.interact}] ${st.actionLabel}`, 0, floatY - 26);
      ctx.fillText(`[${sc.interact}] ${st.actionLabel}`, 0, floatY - 26);
    } else if (state && state.onboardingTarget === st.id) {
      // Bright animated golden quest beacon guiding new players to Hero -> Weapon -> Embark!
      const bob = Math.sin(this.time * 5.2) * 5;
      const beaconPulse = 0.65 + 0.35 * Math.sin(this.time * 4.5);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.85 * beaconPulse})`;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.ellipse(0, 6, 56 + beaconPulse * 8, 30 + beaconPulse * 4, 0, 0, Math.PI * 2);
      ctx.stroke();

      const tag =
        st.id === 'heroes'
          ? '⬇ STEP 1: PICK HERO'
          : st.id === 'weapons'
          ? '⬇ STEP 2: PICK WEAPON'
          : st.id === 'mirror'
          ? '⬇ UPGRADE SKILLS HERE!'
          : '⬇ STEP 3: EMBARK!';
      ctx.fillStyle = '#fde047';
      ctx.font = '900 12.5px "Segoe UI", sans-serif';
      ctx.lineWidth = 3.8;
      ctx.strokeStyle = '#09090d';
      ctx.strokeText(tag, 0, floatY - 28 + bob);
      ctx.fillText(tag, 0, floatY - 28 + bob);
    }

    ctx.restore();
  }

  drawTrainingDummy(ctx, d) {
    const wobble = d.wobble ? Math.sin(d.wobble * 32) * d.wobble * 0.48 : 0;
    const flash = d.hitFlash > 0;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.scale(1.18, 1.18);

    // Shadow & straw base ring
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heavy wooden base stand
    ctx.fillStyle = '#5c3b20';
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 3, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(wobble);

    // Upright wooden post & crossbar arms
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(-4, -52, 8, 54);
    ctx.strokeRect(-4, -52, 8, 54);
    ctx.fillRect(-24, -36, 48, 7);
    ctx.strokeRect(-24, -36, 48, 7);

    // Stuffed burlap torso painted with Saruman's White Hand target!
    ctx.fillStyle = flash ? '#ffffff' : '#b48a5a';
    ctx.beginPath();
    ctx.roundRect(-14, -44, 28, 30, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -29, 6, 0, Math.PI * 2);
    ctx.fill();

    // Wooden Orc helmet head
    ctx.fillStyle = flash ? '#ffffff' : '#c8a172';
    ctx.beginPath();
    ctx.arc(0, -54, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Painted angry eyes + rusty orc iron pot-helm
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, -57, 11.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-5, -55, 3, 2.5);
    ctx.fillRect(2, -55, 3, 2.5);

    // Label overhead
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 11.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#09090d';
    ctx.strokeText('⚔ Training Dummy', 0, -76);
    ctx.fillText('⚔ Training Dummy', 0, -76);

    ctx.restore();
  }

  // High-detail articulated Lord of the Rings heroes (delegated to art.js!)
  drawPlayer(ctx, p, ringActive) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(ENTITY_SCALE, ENTITY_SCALE);
    ctx.translate(-p.x, -p.y);
    drawDetailedHero(ctx, p, ringActive, this.time);
    ctx.restore();

    // Crisp ground aim arc + Hold-to-Charge golden ring!
    const pal = p.character.palette;
    const weapon = p.weapon || { glow: pal.glow };
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.strokeStyle = ringActive ? '#fde047' : (weapon.glow || pal.glow) + 'bb';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 2, 33, p.aimAngle - 0.36, p.aimAngle + 0.36);
    ctx.stroke();

    if (p.isCharging && p.chargeTime > 0.14) {
      const pct = Math.min(1, p.chargeTime / (p.chargeRequired || 0.52));
      ctx.strokeStyle = p.chargeReady ? '#ffffff' : 'rgba(253, 224, 71, 0.9)';
      ctx.lineWidth = p.chargeReady ? 5 : 3.4;
      ctx.beginPath();
      ctx.arc(0, 2, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
      if (p.chargeReady) {
        const pulse = 0.45 + 0.3 * Math.sin(this.time * 18);
        ctx.fillStyle = `rgba(253, 224, 71, ${pulse})`;
        ctx.beginPath();
        ctx.arc(0, -24, 34, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // High-detail articulated Tolkien enemies & bosses (delegated to art.js!)
  drawEnemy(ctx, e, bossShared = null) {
    if (e.isDummy) {
      this.drawTrainingDummy(ctx, e);
      return;
    }

    ctx.save();
    ctx.translate(e.x, e.y);

    const r = e.radius;
    const burning = e.burnTimer > 0;
    const spriteScale = e.isBoss ? ENTITY_SCALE : e.isMiniBoss ? 1.2 : ENTITY_SCALE;

    if (e.phaseAlpha !== undefined && e.phaseAlpha < 1) {
      ctx.globalAlpha = Math.max(0.15, e.phaseAlpha);
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 7, r * 1.06, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boss Frenzy or Mini-Boss Elite floor aura
    if (e.isBoss && bossShared && bossShared.frenzy) {
      const fp = 0.6 + 0.4 * Math.sin(this.time * 10);
      ctx.strokeStyle = `rgba(255, 110, 30, ${0.75 * fp})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 6, r * 1.5, r * 0.88, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.isMiniBoss) {
      const mp = 0.72 + 0.28 * Math.sin(this.time * 7);
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.85 * mp})`;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 6, r * 1.4, r * 0.82, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Detailed articulated body, armor, limbs & weapon scaled boldly for dungeon readability!
    ctx.save();
    ctx.scale(spriteScale, spriteScale);
    drawDetailedEnemy(ctx, e, bossShared, this.time);
    ctx.restore();

    if (e.isMiniBoss) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 12.5px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#09090d';
      ctx.strokeText(`👑 ${e.name}`, 0, -r * 3.05 - 12);
      ctx.fillText(`👑 ${e.name}`, 0, -r * 3.05 - 12);
    }

    if (burning) {
      ctx.fillStyle = 'rgba(255, 120, 30, 0.78)';
      ctx.beginPath();
      ctx.arc(Math.sin(this.time * 18) * 9, -r * 1.15, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Separate HP bars for EACH Nazgûl (identical styling so real vs decoy is genuinely confusing!)
    if (e.isBoss && e.bossId === 'nazgul') {
      const bw = 68;
      const by = -114;
      ctx.fillStyle = 'rgba(8, 8, 14, 0.9)';
      ctx.fillRect(-bw / 2 - 2, by - 2, bw + 4, 10);
      ctx.strokeStyle = '#c9a14a';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-bw / 2 - 2, by - 2, bw + 4, 10);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), 6);
    } else if (!e.isBoss && (e.hp < e.maxHp || e.armor > 0)) {
      const bw = Math.max(38, r * 1.9);
      const by = -r * 2.85;
      ctx.fillStyle = 'rgba(8, 8, 12, 0.88)';
      ctx.fillRect(-bw / 2 - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), 5);
      if (e.armor > 0) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-bw / 2, by - 4, bw * Math.max(0, e.armor / e.maxArmor), 3);
      }
    }

    ctx.restore();
  }

  drawPortal(ctx, portal) {
    const p = 1 - portal.timer / portal.duration;
    ctx.save();
    ctx.translate(portal.x, portal.y);
    ctx.strokeStyle = portal.color || '#ff8c38';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36 * (0.4 + 0.6 * p), 22 * (0.4 + 0.6 * p), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = (portal.color || '#ff8c38') + '44';
    ctx.fill();
    ctx.restore();
  }

  drawTelegraphs(ctx, telegraphs) {
    for (const t of telegraphs) {
      const progress = 1 - t.life / t.maxLife;
      ctx.save();
      if (t.type === 'circle') {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
        ctx.strokeStyle = t.color || 'rgba(248, 113, 113, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, t.radius, t.radius * 0.64, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, t.radius * progress, t.radius * 0.64 * progress, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (t.type === 'line') {
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.38)';
        ctx.lineWidth = t.width || 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(t.x, t.y);
        ctx.lineTo(t.x2, t.y2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
        ctx.lineWidth = Math.max(3, (t.width || 22) * progress * 0.45);
        ctx.beginPath();
        ctx.moveTo(t.x, t.y);
        ctx.lineTo(t.x2, t.y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawShockwaves(ctx, shockwaves) {
    for (const s of shockwaves) {
      const alpha = s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth * alpha;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.radius, s.radius * 0.64, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawSlashArcs(ctx, slashArcs) {
    for (const s of slashArcs) {
      const alpha = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y - 14);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth * (0.4 + 0.6 * alpha);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, s.angle - s.spread * 0.5, s.angle + s.spread * 0.5);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, s.lineWidth * 0.35 * alpha);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius - 3, s.angle - s.spread * 0.4, s.angle + s.spread * 0.4);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawProjectile(ctx, proj) {
    ctx.save();
    ctx.translate(proj.x, proj.y - 14);
    ctx.rotate(proj.angle);

    if (proj.shape === 'crescent') {
      ctx.strokeStyle = proj.color;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-6, 0, 18, -0.95, 0.95);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else if (proj.shape === 'spear') {
      ctx.strokeStyle = '#09090d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(18, 0);
      ctx.stroke();
      ctx.strokeStyle = proj.color;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(13, -5);
      ctx.lineTo(13, 5);
      ctx.closePath();
      ctx.fill();
    } else if (proj.shape === 'arrow') {
      ctx.strokeStyle = '#09090d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.strokeStyle = proj.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(9, -4);
      ctx.lineTo(9, 4);
      ctx.closePath();
      ctx.fill();
    } else if (proj.shape === 'axe') {
      ctx.rotate(this.time * 18);
      ctx.fillStyle = proj.color;
      ctx.strokeStyle = '#0a090d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 12, -0.9, 0.9);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 12, Math.PI - 0.9, Math.PI + 0.9);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, proj.radius * 1.9);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, proj.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawPickup(ctx, item) {
    const bob = Math.sin(this.time * 5 + item.x) * 4;
    ctx.save();
    ctx.translate(item.x, item.y + bob);
    ctx.fillStyle = item.color;
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -8, item.radius || 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawLightning(ctx, bolts) {
    for (const b of bolts) {
      ctx.save();
      ctx.globalAlpha = b.life / b.maxLife;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      b.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y - 16) : ctx.lineTo(pt.x, pt.y - 16)));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 10, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawFloatingTexts(ctx, texts) {
    for (const t of texts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.font = `900 ${t.size}px "Cinzel", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#09090d';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  drawScreenOverlays(ctx, biome, player, ringActive, state) {
    const isCaveDungeon = !state.isHub && !state.isBossRoom && !state.isBonusRoom;
    const isMoria = biome && biome.id === 'amon_hen';
    const vigInner = isCaveDungeon ? 0.29 : 0.34;
    const vigEdgeAlpha = isCaveDungeon ? (isMoria ? 0.72 : 0.65) : 0.58;
    const vig = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      Math.min(this.width, this.height) * vigInner,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(4, 4, 10, ${vigEdgeAlpha})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    // Sauron One Ring dramatic golden-crimson screen tint when Sauron slips on the Ring!
    if (state.sauronRingAnim) {
      ctx.save();
      const sGrad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        Math.min(this.width, this.height) * 0.28,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.68
      );
      sGrad.addColorStop(0, 'rgba(0,0,0,0)');
      sGrad.addColorStop(0.7, 'rgba(180, 60, 10, 0.16)');
      sGrad.addColorStop(1, 'rgba(251, 191, 36, 0.55)');
      ctx.fillStyle = sGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Dramatic top-center warning subtitle during Sauron's Ring invisibility
      if (state.sauronRingAnim.stage === 'casting' || state.sauronRingAnim.stage === 'invisible') {
        ctx.fillStyle = '#fde047';
        ctx.font = '900 18px "Cinzel", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#09090d';
        const msg =
          state.sauronRingAnim.stage === 'casting'
            ? '💍 SAURON SLIPS ON THE ONE RING!'
            : '💍 SAURON IS INVISIBLE — TRACK HIS ASH FOOTPRINTS!';
        ctx.strokeText(msg, this.width * 0.5, 114);
        ctx.fillText(msg, this.width * 0.5, 114);
      }
      ctx.restore();
    }

    if (ringActive) {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 35, 65, 0.28)';
      ctx.fillRect(0, 0, this.width, this.height);

      const ringBorder = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        Math.min(this.width, this.height) * 0.32,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.65
      );
      ringBorder.addColorStop(0, 'rgba(0,0,0,0)');
      ringBorder.addColorStop(0.75, 'rgba(130, 170, 255, 0.14)');
      ringBorder.addColorStop(1, 'rgba(255, 196, 56, 0.55)');
      ctx.fillStyle = ringBorder;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    if (player.hp / player.maxHp <= 0.25) {
      const pulse = 0.22 + 0.14 * Math.sin(this.time * 6);
      ctx.strokeStyle = `rgba(220, 38, 38, ${pulse})`;
      ctx.lineWidth = 28;
      ctx.strokeRect(0, 0, this.width, this.height);
    }

    if (state.damageFlash > 0) {
      ctx.fillStyle = `rgba(220, 38, 38, ${state.damageFlash * 0.35})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  // Children of Morta-style Fog-of-War Dungeon Exploration Minimap (bottom-right)
  drawDungeonMinimap(ctx, state) {
    const bounds = state.bounds || ARENA;
    const mapW = 198;
    const mapH = 134;
    const pad = 16;
    const x0 = this.width - mapW - pad;
    const y0 = this.height - mapH - pad;
    const innerPad = 10;
    const drawW = mapW - innerPad * 2;
    const drawH = mapH - innerPad * 2 - 14;
    const originX = x0 + mapW * 0.5;
    const originY = y0 + 18 + drawH * 0.5;
    const sx = drawW / (bounds.rx * 2);
    const sy = drawH / (bounds.ry * 2);
    const toMapX = (wx) => originX + wx * sx;
    const toMapY = (wy) => originY + wy * sy;

    ctx.save();
    // Dark stone parchment frame
    ctx.fillStyle = 'rgba(10, 12, 18, 0.84)';
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.62)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x0, y0, mapW, mapH, 10);
    ctx.fill();
    ctx.stroke();

    // Header label
    const aliveCount = (state.enemies || []).filter((e) => !e.dead).length;
    ctx.fillStyle = '#e2c97c';
    ctx.font = 'bold 10px "Cinzel", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('CAVERN MAP', x0 + 10, y0 + 13);
    ctx.textAlign = 'right';
    ctx.fillStyle = state.roomCleared ? '#4ade80' : '#f87171';
    ctx.fillText(state.roomCleared ? 'CLEARED ✦' : `${aliveCount} FOES`, x0 + mapW - 10, y0 + 13);

    // Clip to octagonal dungeon silhouette
    const poly = getArenaPolygon(1, bounds);
    ctx.save();
    ctx.beginPath();
    poly.forEach((pt, i) => {
      const mx = toMapX(pt.x);
      const my = toMapY(pt.y);
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(20, 24, 34, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.clip();

    // Fog-of-War: illuminate explored 200x200 world cells!
    const explored = state.exploredCells;
    if (explored && explored.size > 0) {
      const cellW = 200 * sx;
      const cellH = 200 * sy;
      ctx.fillStyle = 'rgba(130, 152, 186, 0.34)';
      for (const key of explored) {
        const [cxStr, cyStr] = key.split(',');
        const cx = Number(cxStr);
        const cy = Number(cyStr);
        ctx.fillRect(toMapX(cx * 200), toMapY(cy * 200), cellW + 0.8, cellH + 0.8);
      }
    }

    const isExplored = (wx, wy) => {
      if (!explored || explored.size === 0) return false;
      const gx = Math.floor(wx / 200);
      const gy = Math.floor(wy / 200);
      return explored.has(`${gx},${gy}`);
    };

    // Draw corridor walls & chasms in explored areas so dungeon passages sketch out live!
    if (state.walls) {
      for (const w of state.walls) {
        const left = w.x - w.w * 0.5;
        const top = w.y - w.h * 0.5;
        if (!isExplored(w.x, w.y) && !isExplored(left, top) && !isExplored(w.x + w.w * 0.5, w.y + w.h * 0.5)) {
          continue;
        }
        ctx.fillStyle = w.style === 'chasm' ? 'rgba(6, 8, 14, 0.95)' : 'rgba(203, 213, 225, 0.58)';
        ctx.fillRect(toMapX(left), toMapY(top), Math.max(2, w.w * sx), Math.max(2, w.h * sy));
      }
    }

    // Discovered unopened hidden caches (subtle golden glints)
    if (state.hiddenProps) {
      for (const hp of state.hiddenProps) {
        if (hp.opened || !hp.discovered) continue;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(toMapX(hp.x), toMapY(hp.y), 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Alerted enemies (or final <= 4 remaining foes) shown as tactical red/orange markers
    const showAllFoes = aliveCount <= 4;
    for (const e of state.enemies || []) {
      if (e.dead || e.invisible) continue;
      if (!e.alerted && !showAllFoes && !isExplored(e.x, e.y)) continue;
      ctx.fillStyle = e.isMiniBoss ? '#fb923c' : '#ef4444';
      ctx.beginPath();
      ctx.arc(toMapX(e.x), toMapY(e.y), e.isMiniBoss ? 3.5 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Open northern exit doors when chamber is cleared
    if (state.roomCleared && state.doors) {
      ctx.fillStyle = '#fde047';
      for (const d of state.doors) {
        ctx.fillRect(toMapX(d.x) - 6, toMapY(d.y) - 2, 12, 4);
      }
    }

    // Player pulsing golden beacon
    const px = toMapX(state.player.x);
    const py = toMapY(state.player.y);
    const pulse = 0.65 + 0.35 * Math.sin(this.time * 7);
    ctx.fillStyle = `rgba(253, 224, 71, ${0.42 * pulse})`;
    ctx.beginPath();
    ctx.arc(px, py, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }
}
