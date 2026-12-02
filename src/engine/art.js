// High-detail cel-shaded anatomical renderer for Middle-earth Heroes, Enemies, Allies & Bosses
// Distinct legs/boots, layered cloaks, sculpted armor/tunics, articulated arms/hands & held weapons!

function drawLimb(ctx, x1, y1, x2, y2, width, color, outline = '#09090d') {
  ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + 3.2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawHeldWeapon(ctx, wType, pal, time, attackAnim, isCharging) {
  ctx.strokeStyle = '#09090d';
  ctx.lineWidth = 2;

  if (wType === 'bow' || wType === 'greatbow' || wType === 'fire_shortbow') {
    const bowCol = wType === 'fire_shortbow' ? '#b45309' : wType === 'greatbow' ? '#f5deb3' : '#c9a059';
    const bowR = wType === 'greatbow' ? 22 : wType === 'fire_shortbow' ? 15 : 18;
    // Bow grip & recurved limbs
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = (wType === 'greatbow' ? 6.5 : 5.5);
    ctx.beginPath();
    ctx.arc(10, 0, bowR, -Math.PI * 0.46, Math.PI * 0.46);
    ctx.stroke();
    ctx.strokeStyle = bowCol;
    ctx.lineWidth = (wType === 'greatbow' ? 3.8 : 3);
    ctx.stroke();

    // Taut bowstring pulling back when charging/firing
    const pull = isCharging ? 2 : attackAnim > 0 ? 5 : 10;
    ctx.strokeStyle = wType === 'fire_shortbow' ? '#ff9638' : '#f1f5f9';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(13, -bowR + 1);
    ctx.lineTo(pull, 0);
    ctx.lineTo(13, bowR - 1);
    ctx.stroke();

    // Nocked glowing arrow
    ctx.strokeStyle = wType === 'fire_shortbow' ? '#ff6a1a' : '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pull, 0);
    ctx.lineTo(bowR + 14, 0);
    ctx.stroke();
  } else if (wType === 'twin_daggers') {
    // Gleaming curved twin Elven white knives
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(8, side * 7);
      ctx.quadraticCurveTo(22, side * 11, 31, side * 4);
      ctx.lineTo(11, side * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(6, side * 6 - 1.5, 4, 3);
    }
  } else if (wType === 'scimitar') {
    // Curved golden Rohirrim Sabre
    ctx.fillStyle = '#e0b956';
    ctx.fillRect(7, -6, 4, 12);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(11, -3);
    ctx.quadraticCurveTo(28, -14, 43, -3);
    ctx.quadraticCurveTo(28, -1, 11, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (wType === 'spear') {
    // Aeglos gleaming silver-blue Elven War-Spear
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(42, 0);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(39, -5);
    ctx.lineTo(56, 0);
    ctx.lineTo(39, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (wType === 'hammer') {
    // Durin's Forge War-Hammer with glowing molten rune head
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(34, 0);
    ctx.stroke();
    ctx.strokeStyle = '#6e4c30';
    ctx.lineWidth = 3.6;
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(24, -14, 15, 28, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(28, -9, 7, 18);
  } else if (wType === 'axe') {
    // Bearded Dwarven Battle-Axe with double crescent steel edge
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(35, 0);
    ctx.stroke();
    ctx.strokeStyle = '#6e4c30';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(22, -15);
    ctx.quadraticCurveTo(40, 0, 22, 15);
    ctx.lineTo(18, 4);
    ctx.lineTo(18, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dca147';
    ctx.fillRect(20, -4, 4, 8);
  } else if (wType === 'wand') {
    // Carved Istari Wand with crackling ember jewel
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
    ctx.strokeStyle = '#7c4d2b';
    ctx.lineWidth = 3;
    ctx.stroke();
    const r = 5.5 + Math.sin(time * 12) * 1.3;
    ctx.fillStyle = '#ffae42';
    ctx.beginPath();
    ctx.arc(32, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(32, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (wType === 'staff_sword') {
    // Tall Wizard Staff of Anor with blazing crown crystal
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(36, 0);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    const r = 7 + Math.sin(time * 9) * 1.4;
    ctx.fillStyle = '#ffe082';
    ctx.beginPath();
    ctx.arc(38, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(38, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (wType === 'starlight') {
    const rOrb = 8 + Math.sin(time * 8) * 1.5;
    const g = ctx.createRadialGradient(24, 0, 1, 24, 0, rOrb * 2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#9ee8ff');
    g.addColorStop(1, 'rgba(158,232,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(24, 0, rOrb * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (wType === 'shield_sword') {
    // Gondorian Broadsword + Ornate Rimmed Shield on off-hand
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(8, -6, 4, 12);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(12, -3);
    ctx.lineTo(37, 0);
    ctx.lineTo(12, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shield
    ctx.fillStyle = '#1f2937';
    ctx.strokeStyle = '#e0c068';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(13, 14, 9, 14, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(11, 9, 4, 10);
  } else if (wType === 'greatsword') {
    // Narsil colossal royal greatsword with engraved golden crossguard
    ctx.fillStyle = '#e8b954';
    ctx.fillRect(7, -9, 5, 18);
    ctx.fillStyle = '#f8e6b5';
    ctx.beginPath();
    ctx.moveTo(12, -4.5);
    ctx.lineTo(48, 0);
    ctx.lineTo(12, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(42, 0);
    ctx.stroke();
  } else {
    // Westernesse Longsword / Andúril
    ctx.fillStyle = '#e0b956';
    ctx.fillRect(7, -7, 4.5, 14);
    ctx.fillStyle = '#e2edf8';
    ctx.beginPath();
    ctx.moveTo(11.5, -3.4);
    ctx.lineTo(42, 0);
    ctx.lineTo(11.5, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(36, 0);
    ctx.stroke();
  }
}

export function drawDetailedHero(ctx, p, ringActive, time) {
  const pal = p.character.palette;
  const id = p.character.id;
  const speed = Math.hypot(p.vx, p.vy);
  const moving = speed > 14;
  const stridePhase = time * 14.5;
  const stride = moving ? Math.sin(stridePhase) : 0;
  const walkBob = moving ? Math.abs(stride) * 4.5 : Math.sin(time * 3.1) * 1.4;
  const facingLeft = Math.cos(p.aimAngle) < 0;
  const dir = facingLeft ? -1 : 1;
  const isDwarf = id === 'gimli';
  const scaleH = isDwarf ? 0.88 : 1.05;
  const scaleW = isDwarf ? 1.15 : 1.02;
  const weapon = p.weapon || { weaponType: 'sword', color: pal.weapon, glow: pal.glow };
  const wType = weapon.weaponType;

  ctx.save();
  ctx.translate(p.x, p.y);

  // Soft Ground Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 22 * scaleW, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Magical character aura motes
  if (id === 'galadriel' || id === 'gandalf') {
    const auraCol = id === 'galadriel' ? '#a6f0ff' : '#ffe082';
    for (let i = 0; i < 3; i++) {
      const a = time * 2.4 + i * ((Math.PI * 2) / 3);
      ctx.fillStyle = auraCol;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 26, -24 + Math.sin(a * 1.4) * 11, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Shield aura
  if (p.shield > 0) {
    ctx.strokeStyle = 'rgba(130, 225, 255, 0.78)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -22, 28, 35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // One Ring spectral transparency
  if (ringActive) {
    ctx.globalAlpha = 0.52;
    const aura = ctx.createRadialGradient(0, -22, 4, 0, -22, 44);
    aura.addColorStop(0, 'rgba(255, 215, 90, 0.8)');
    aura.addColorStop(1, 'rgba(120, 180, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -22, 44, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.invulnTimer > 0 && Math.floor(time * 24) % 2 === 0) {
    ctx.globalAlpha = 0.6;
  }

  const tilt = Math.max(-0.16, Math.min(0.16, p.vx * 0.0004));
  ctx.rotate(tilt);

  ctx.save();
  ctx.translate(0, -walkBob);
  ctx.scale(scaleW, scaleH);

  // 1. LAYERED BILLOWING CLOAK (Back layer)
  const capeSway = Math.sin(time * (moving ? 14 : 3.8)) * (moving ? 5 : 2);
  const capeTrailX = moving ? Math.max(-16, Math.min(16, -p.vx * 0.045)) : -dir * 7;
  ctx.fillStyle = ringActive ? '#a8d0ff' : pal.cloak;
  ctx.strokeStyle = '#09090d';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-13, -34);
  ctx.lineTo(13, -34);
  ctx.quadraticCurveTo(19 + capeTrailX * 0.6, -12, 18 + capeTrailX + capeSway, 5);
  ctx.quadraticCurveTo(capeTrailX * 0.5, 9, -18 + capeTrailX - capeSway, 5);
  ctx.quadraticCurveTo(-19 + capeTrailX * 0.6, -12, -13, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner cloak shadow fold
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.moveTo(-8, -32);
  ctx.lineTo(8, -32);
  ctx.lineTo(10 + capeTrailX * 0.7, 3);
  ctx.lineTo(-10 + capeTrailX * 0.7, 3);
  ctx.closePath();
  ctx.fill();

  // 2. ARTICULATED LEGS & BOOTS (except Galadriel / Gandalf full robes)
  if (id === 'galadriel' || id === 'gandalf') {
    const hemWave = Math.sin(time * (moving ? 12 : 3)) * 2.5;
    ctx.fillStyle = id === 'galadriel' ? '#f1f5f9' : '#cbd5e1';
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-11, -14);
    ctx.lineTo(11, -14);
    ctx.lineTo(15 + hemWave, 5);
    ctx.lineTo(-15 - hemWave, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const legCol = id === 'isildur' || id === 'boromir' ? '#272c38' : '#302822';
    // Left Leg + Boot
    drawLimb(ctx, -5, -13, -6 + stride * 6, 3, 5.2, legCol);
    // Right Leg + Boot
    drawLimb(ctx, 5, -13, 6 - stride * 6, 3, 5.2, legCol);
    // Boot cuffs
    ctx.fillStyle = '#171413';
    ctx.strokeStyle = '#08080c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-6 + stride * 6, 4, 4.8, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(6 - stride * 6, 4, 4.8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Legolas quiver on back
  if (id === 'legolas') {
    ctx.strokeStyle = '#7c552e';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-dir * 8, -16);
    ctx.lineTo(-dir * 16, -42);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(-dir * 16, -43, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. BACK ARM (Off-hand)
  const offShoulderX = -dir * 10;
  const offShoulderY = -30;
  drawLimb(ctx, offShoulderX, offShoulderY, offShoulderX - dir * 5 + stride * 3, -17, 5, pal.tunic);
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(offShoulderX - dir * 5 + stride * 3, -16, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // 4. SCULPTED TORSO, TUNIC / ARMOR & SHOULDERS
  ctx.fillStyle = pal.tunic;
  ctx.strokeStyle = '#09090d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-12, -34);
  ctx.lineTo(12, -34);
  ctx.lineTo(10, -11);
  ctx.lineTo(-10, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Metallic / cloth chest highlight
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(-9, -32, 6, 18);

  // Sculpted shoulder pauldrons / mantle
  ctx.fillStyle = id === 'isildur' || id === 'boromir' ? '#333b4a' : id === 'gimli' ? '#6e4c36' : pal.cloak;
  ctx.beginPath();
  ctx.ellipse(-11, -32, 5.5, 4.5, -0.3, 0, Math.PI * 2);
  ctx.ellipse(11, -32, 5.5, 4.5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Character-specific Chest Armor / Emblems / Belts
  if (id === 'boromir') {
    // Silver White Tree of Gondor + Horn baldric
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, -28);
    ctx.moveTo(0, -23);
    ctx.lineTo(-4.5, -26);
    ctx.moveTo(0, -23);
    ctx.lineTo(4.5, -26);
    ctx.stroke();
    ctx.strokeStyle = '#e0c068';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -32);
    ctx.lineTo(10, -13);
    ctx.stroke();
  } else if (id === 'aragorn') {
    // Leather Ranger baldric + green Leaf of Lórien brooch + belt buckle
    ctx.strokeStyle = '#6e4425';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-9, -33);
    ctx.lineTo(9, -15);
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(-5, -30, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d6b15c';
    ctx.fillRect(-3, -15, 6, 4);
  } else if (id === 'legolas') {
    // Gold-trimmed Elven V-tunic embroidery
    ctx.strokeStyle = '#e2cc7b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, -33);
    ctx.lineTo(0, -22);
    ctx.lineTo(9, -33);
    ctx.stroke();
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(-10, -16, 20, 3.5);
  } else if (id === 'gimli') {
    // Broad Dwarven studded leather & bronze belt
    ctx.fillStyle = '#dca147';
    ctx.fillRect(-11, -17, 22, 5);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-4, -18, 8, 7);
  } else if (id === 'isildur') {
    // Royal golden breastplate chevron
    ctx.strokeStyle = '#e8b954';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-9, -32);
    ctx.lineTo(0, -20);
    ctx.lineTo(9, -32);
    ctx.stroke();
  } else {
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-10, -17, 20, 4);
  }

  // 5. DETAILED HEAD, HAIR, BEARD & HEADGEAR
  ctx.fillStyle = pal.skin;
  ctx.strokeStyle = '#09090d';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -43, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (id === 'gimli') {
    // Sculpted Dwarven iron-and-bronze helmet with noseguard + thick braided fiery beard
    ctx.fillStyle = '#8b95a1';
    ctx.beginPath();
    ctx.arc(0, -46, 11.4, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dca147';
    ctx.fillRect(-11.5, -47, 23, 3.8);
    ctx.fillRect(-1.8, -56, 3.6, 15);
    const beardWag = Math.sin(time * 10) * 1.2;
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-9, -39);
    ctx.lineTo(9, -39);
    ctx.lineTo(7.5 + beardWag, -20);
    ctx.lineTo(0 + beardWag, -16);
    ctx.lineTo(-7.5 + beardWag, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold beard clasps
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-5, -26, 3.5, 2.2);
    ctx.fillRect(1.5, -26, 3.5, 2.2);
  } else if (id === 'gandalf') {
    const beardSway = Math.sin(time * 5) * 1.8;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-8, -38);
    ctx.lineTo(8, -38);
    ctx.lineTo(4.5 + beardSway, -15);
    ctx.lineTo(-4.5 + beardSway, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Iconic wide-brimmed pointed wizard hat
    ctx.fillStyle = '#536173';
    ctx.beginPath();
    ctx.ellipse(0, -50, 19, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#68778a';
    ctx.beginPath();
    ctx.moveTo(-10, -51);
    ctx.lineTo(facingLeft ? 4 : -4, -76);
    ctx.lineTo(10, -51);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (id === 'galadriel') {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-11, -44);
    ctx.quadraticCurveTo(-14, -24, -9 + capeSway * 0.4, -12);
    ctx.lineTo(9 + capeSway * 0.4, -12);
    ctx.quadraticCurveTo(14, -24, 11, -44);
    ctx.arc(0, -44, 11, 0, Math.PI, true);
    ctx.fill();
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(0, -42, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8, -48);
    ctx.lineTo(0, -54);
    ctx.lineTo(8, -48);
    ctx.stroke();
  } else if (id === 'legolas') {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(0, -45, 11.2, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(12 + capeTrailX * 0.35, -24);
    ctx.lineTo(-12 + capeTrailX * 0.35, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(0, -42, 8.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'isildur') {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(0, -45, 10.6, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -39, 8.5, 0.2, Math.PI - 0.2);
    ctx.fill();
    ctx.fillStyle = '#e8b954';
    ctx.beginPath();
    ctx.moveTo(-10, -49);
    ctx.lineTo(-8, -61);
    ctx.lineTo(-3, -53);
    ctx.lineTo(0, -63);
    ctx.lineTo(3, -53);
    ctx.lineTo(8, -61);
    ctx.lineTo(10, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Aragorn / Boromir wavy shoulder-length hair + sculpted beard
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(0, -45, 11.4, Math.PI * 0.82, Math.PI * 2.18);
    ctx.lineTo(12, -32);
    ctx.lineTo(7, -36);
    ctx.lineTo(-7, -36);
    ctx.lineTo(-12, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -39, 8.4, 0.22, Math.PI - 0.22);
    ctx.fill();
  }

  // Expressive eyes
  const eyeShift = facingLeft ? -2.2 : 2.2;
  ctx.fillStyle = id === 'galadriel' ? '#38bdf8' : '#111827';
  ctx.fillRect(-3.8 + eyeShift, -45, 2.3, 2.5);
  ctx.fillRect(1.8 + eyeShift, -45, 2.3, 2.5);

  // 6. FRONT WEAPON ARM + HAND + EQUIPPED WEAPON
  ctx.save();
  ctx.translate(dir * 7, -27);
  const swingDir = p.comboStep % 2 === 0 ? 1 : -1;
  const swingOffset = p.attackAnim > 0 ? Math.sin(p.attackAnim * Math.PI * 5) * 1.25 * swingDir : 0;
  ctx.rotate(p.aimAngle + swingOffset);

  // Articulated arm sleeve + forearm reaching to weapon hilt!
  drawLimb(ctx, 0, 0, 12, 0, 5.2, pal.tunic);
  // Gauntleted / gloved hand gripping weapon
  ctx.fillStyle = id === 'isildur' || id === 'boromir' ? '#64748b' : '#4a3525';
  ctx.strokeStyle = '#09090d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(12, 0, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawHeldWeapon(ctx, wType, pal, time, p.attackAnim, p.isCharging && p.chargeTime > 0.14);
  ctx.restore();

  ctx.restore();
  ctx.restore();
}

export function drawDetailedEnemy(ctx, e, bossShared, time) {
  const flash = e.hitFlash > 0;
  const chilled = e.chillTimer > 0;
  const r = e.radius;
  const moving = Math.hypot(e.vx, e.vy) > 16;
  const stride = moving ? Math.sin(time * 14 + e.seed) : 0;
  const windupRaise = e.state === 'windup' ? -0.95 : 0;
  const facingLeft = Math.cos(e.angle) < 0;
  const dir = facingLeft ? -1 : 1;

  if (e.isBoss) {
    drawDetailedBoss(ctx, e, bossShared, flash, chilled, time);
    return;
  }

  const bob = moving ? Math.abs(stride) * 4 : Math.sin(time * 3.8 + e.seed) * 1.4;

  if (e.maxArmor >= 60 && e.armor > 0) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 5, r * 1.2, r * 0.68, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(0, -bob);
  ctx.strokeStyle = '#09090d';
  ctx.lineWidth = 2.3;

  if (e.typeId === 'warg') {
    const gallop = Math.sin(time * 18 + e.seed) * 7;
    // Back & front articulated limbs
    drawLimb(ctx, -11 * dir, -8, (-16 + gallop) * dir, 5, 4.5, '#2b2523');
    drawLimb(ctx, -5 * dir, -8, (-9 - gallop) * dir, 5, 4.5, '#3b3330');
    drawLimb(ctx, 11 * dir, -8, (16 - gallop) * dir, 5, 4.8, '#2b2523');
    drawLimb(ctx, 6 * dir, -8, (10 + gallop) * dir, 5, 4.8, '#3b3330');
    // Bushy wolf tail
    drawLimb(ctx, -18 * dir, -14, -28 * dir, -18 + gallop * 0.4, 5, '#3b3330');
    // Muscular wolf body + dark mane
    ctx.fillStyle = flash ? '#ffffff' : chilled ? '#6bc5ff' : '#433b38';
    ctx.beginPath();
    ctx.ellipse(0, -14, r * 1.18, r * 0.64, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#262120';
    ctx.beginPath();
    ctx.ellipse(6 * dir, -18, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wolf snout & fangs
    ctx.fillStyle = flash ? '#ffffff' : '#4a423e';
    ctx.beginPath();
    ctx.ellipse(17 * dir, -18, 10.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(19 * dir - 1.5, -20, 3.4, 2.6);
  } else if (e.typeId === 'crebain_swarm') {
    for (let ci = 0; ci < 4; ci++) {
      const ang = time * 7.5 + ci * 1.57 + e.seed;
      const bx = Math.cos(ang) * 14;
      const by = -26 + Math.sin(ang * 1.5) * 8;
      const wing = Math.sin(time * 26 + ci * 1.3) * 7;
      ctx.strokeStyle = flash ? '#ffffff' : '#090910';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + wing);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + 11, by + wing);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx - 1, by - 1, 2.6, 2.2);
    }
  } else if (e.typeId === 'barrow_wight' || e.typeId === 'morgul_stalker') {
    const floatW = Math.sin(time * 6 + e.seed) * 5;
    ctx.translate(0, floatW);
    for (let wi = 0; wi < 2; wi++) {
      const wa = time * 4 + wi * Math.PI + e.seed;
      ctx.fillStyle = e.accent;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(Math.cos(wa) * 22, -26 + Math.sin(wa) * 8, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const hem = Math.sin(time * 8 + e.seed) * 4;
    ctx.fillStyle = flash ? '#ffffff' : chilled ? '#6bc5ff' : e.color;
    ctx.strokeStyle = e.accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(18, -16);
    ctx.lineTo(14 + hem, 6);
    ctx.lineTo(0, -2);
    ctx.lineTo(-14 - hem, 6);
    ctx.lineTo(-18, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Articulated skeletal arms + Morgul blades or cursed staff
    drawLimb(ctx, -10, -32, -18, -22 + Math.sin(time * 6) * 3, 4, '#243038');
    drawLimb(ctx, 10, -32, 18, -22 - Math.sin(time * 6) * 3, 4, '#243038');

    ctx.fillStyle = e.typeId === 'barrow_wight' ? '#cbd5e1' : '#05060a';
    ctx.beginPath();
    ctx.arc(0, -40, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = e.accent;
    ctx.fillRect(-4, -42, 3, 3);
    ctx.fillRect(2, -42, 3, 3);
    if (e.typeId === 'morgul_stalker') {
      ctx.save();
      ctx.translate(0, -24);
      ctx.rotate(e.angle + windupRaise);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(10, -8, 20, 3.2);
      ctx.fillRect(10, 5, 20, 3.2);
      ctx.restore();
    }
  } else if (e.typeId === 'olog_hai') {
    // Hulking articulated Olog-hai War Troll!
    drawLimb(ctx, -12, -20, -14 + stride * 7, 4, 11, '#3c403c');
    drawLimb(ctx, 12, -20, 14 - stride * 7, 4, 11, '#3c403c');
    // Armored Troll torso
    ctx.fillStyle = flash ? '#ffffff' : chilled ? '#6bc5ff' : '#4a4f4a';
    ctx.beginPath();
    ctx.roundRect(-28, -68, 56, 52, 14);
    ctx.fill();
    ctx.stroke();
    // Iron breast-strap & spiked shoulder plates
    ctx.fillStyle = '#27272a';
    ctx.beginPath();
    ctx.arc(-28, -54, 13, 0, Math.PI * 2);
    ctx.arc(28, -54, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-26, -40, 52, 9);
    // Off-hand massive arm
    drawLimb(ctx, -26, -50, -34, -22 - stride * 5, 10, '#545a54');
    // Troll head + tusks
    ctx.fillStyle = flash ? '#fff' : '#636b63';
    ctx.beginPath();
    ctx.arc(0, -76, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(-5, -78, 3.8, 3);
    ctx.fillRect(2, -78, 3.8, 3);
    // Weapon arm + giant iron-banded war club
    ctx.save();
    ctx.translate(22, -48);
    ctx.rotate(e.angle + windupRaise);
    drawLimb(ctx, 0, 0, 18, 0, 10, '#545a54');
    ctx.fillStyle = '#3f2e24';
    ctx.strokeStyle = '#09090d';
    ctx.beginPath();
    ctx.roundRect(14, -7, 46, 14, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(46, -9, 6, 18);
    ctx.restore();
  } else {
    // Detailed Articulated Humanoid Warriors (Orcs, Goblins, Uruk-hai, Dunlendings, Haradrim, Sorcerers, War-Drummer)
    const legCol = e.typeId.includes('uruk') ? '#1f1d22' : '#322b25';
    drawLimb(ctx, -r * 0.3, -r * 0.55, -r * 0.32 + stride * 5, 4, 5.2, legCol);
    drawLimb(ctx, r * 0.3, -r * 0.55, r * 0.32 - stride * 5, 4, 5.2, legCol);

    // Cloak for Sorcerers / Pyromancers / Dunlendings / Black Uruk
    if (e.typeId === 'corrupted_man' || e.typeId === 'haradrim_sorcerer' || e.typeId === 'dunland_pyromancer' || e.typeId === 'black_uruk') {
      ctx.fillStyle = e.typeId === 'haradrim_sorcerer' ? '#241033' : e.typeId === 'dunland_pyromancer' ? '#3b1510' : '#261b18';
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 1.4);
      ctx.lineTo(r * 0.65, -r * 1.4);
      ctx.lineTo(r * 0.9, 3);
      ctx.lineTo(-r * 0.9, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Back Arm
    drawLimb(ctx, -dir * r * 0.58, -r * 1.25, -dir * r * 0.85, -r * 0.72 + stride * 3, 4.6, e.color);

    // Sculpted Torso & Armor
    ctx.fillStyle = flash ? '#ffffff' : chilled ? '#6bc5ff' : e.color;
    ctx.beginPath();
    ctx.roundRect(-r * 0.66, -r * 1.5, r * 1.32, r * 1.15, 6);
    ctx.fill();
    ctx.stroke();

    // Shoulder armor pads
    ctx.fillStyle = e.typeId.includes('uruk') ? '#2c2b33' : '#3f3830';
    ctx.beginPath();
    ctx.ellipse(-r * 0.65, -r * 1.35, 5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.65, -r * 1.35, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White Hand of Saruman on Uruk-hai, War Drum on Drummer, Sash on others
    if (e.typeId === 'moria_drummer') {
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -14, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const beat = Math.sin(time * 16 + e.seed) * 4;
      drawLimb(ctx, -12, -24, -4, -15 + beat, 3.2, '#fef3c7');
      drawLimb(ctx, 12, -24, 4, -15 - beat, 3.2, '#fef3c7');
    } else if (e.typeId.includes('uruk') && e.typeId !== 'black_uruk') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, -r * 0.92, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-4, -r * 1.08, 8, 3);
    } else {
      ctx.fillStyle = e.accent;
      ctx.fillRect(-r * 0.52, -r * 0.92, r * 1.04, 5);
    }

    // Head & Distinct Helmets / Turbans / Ears
    ctx.fillStyle = flash ? '#fff' : e.typeId.includes('uruk') ? '#262429' : e.typeId === 'haradrim_lancer' ? '#b91c1c' : '#6c7a56';
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -r * 1.72, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (e.typeId === 'goblin_archer') {
      ctx.beginPath();
      ctx.moveTo(-8, -r * 1.75);
      ctx.lineTo(-16, -r * 1.95);
      ctx.lineTo(-6, -r * 1.56);
      ctx.moveTo(8, -r * 1.75);
      ctx.lineTo(16, -r * 1.95);
      ctx.lineTo(6, -r * 1.56);
      ctx.fill();
    } else if (e.typeId === 'haradrim_lancer') {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-9, -r * 1.96, 18, 3.5);
    } else if (e.typeId === 'black_uruk' || e.typeId === 'haradrim_sorcerer') {
      ctx.fillStyle = '#18181f';
      ctx.beginPath();
      ctx.moveTo(-8, -r * 1.96);
      ctx.lineTo(-6, -r * 2.42);
      ctx.lineTo(0, -r * 2.1);
      ctx.lineTo(6, -r * 2.42);
      ctx.lineTo(8, -r * 1.96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.typeId === 'orc' || e.typeId === 'uruk_hai') {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(-5, -r * 2.02);
      ctx.lineTo(0, -r * 2.38);
      ctx.lineTo(5, -r * 2.02);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing Fierce Eyes
    ctx.fillStyle = e.typeId === 'haradrim_sorcerer' ? '#d966ff' : '#ff4d2e';
    ctx.fillRect(-4, -r * 1.76, 3, 2.5);
    ctx.fillRect(2, -r * 1.76, 3, 2.5);

    // Front Articulated Weapon Arm + Held Weapon!
    if (e.typeId !== 'moria_drummer') {
      ctx.save();
      ctx.translate(dir * r * 0.45, -r * 1.1);
      ctx.rotate(e.angle + windupRaise);
      drawLimb(ctx, 0, 0, 12, 0, 4.6, e.color);

      if (e.typeId === 'goblin_archer') {
        ctx.strokeStyle = '#a16207';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(10, 0, 12, -0.95, 0.95);
        ctx.stroke();
      } else if (e.typeId === 'uruk_crossbow') {
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(26, 0);
        ctx.moveTo(21, -9);
        ctx.lineTo(21, 9);
        ctx.stroke();
      } else if (e.typeId === 'fire_runner') {
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(26, 0);
        ctx.stroke();
        ctx.fillStyle = '#ff6a1a';
        ctx.beginPath();
        ctx.arc(28, 0, 7.5 + Math.sin(time * 20) * 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.typeId === 'uruk_pikeman' || e.typeId === 'haradrim_lancer') {
        ctx.strokeStyle = e.typeId === 'haradrim_lancer' ? '#fbbf24' : '#cbd5e1';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(42, 0);
        ctx.stroke();
      } else if (e.typeId === 'dunland_pyromancer' || e.typeId === 'haradrim_sorcerer') {
        ctx.strokeStyle = '#1e1b24';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(28, 0);
        ctx.stroke();
        ctx.fillStyle = e.accent;
        ctx.beginPath();
        ctx.arc(30, 0, 5.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Notched Orc scimitar / Uruk cleaver + Shield
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#09090d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(11, -3);
        ctx.lineTo(34, -1);
        ctx.lineTo(30, 3.5);
        ctx.lineTo(11, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (e.typeId === 'corrupted_man' || e.typeId === 'black_uruk') {
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = e.accent;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(12, 11, 6.5, 10, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  if (e.state === 'windup') {
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -r * 2.45);
  }
  ctx.restore();
}

export function drawDetailedBoss(ctx, b, bossShared, flash, chilled, time) {
  const floatY = b.bossId === 'nazgul' ? Math.sin(time * 5 + b.seed) * 7 : 0;
  const stride = Math.hypot(b.vx, b.vy) > 15 ? Math.sin(time * 11 + b.seed) : 0;
  const windup = b.state === 'windup' ? -0.85 : 0;
  const r = b.radius;

  // Frenzy floor ring
  if (bossShared && bossShared.frenzy) {
    const fp = 0.6 + 0.4 * Math.sin(time * 10);
    ctx.strokeStyle = `rgba(255, 110, 30, ${0.78 * fp})`;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 5, r * 1.48, r * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(0, floatY);

  if (b.bossId === 'boromir') {
    // CORRUPTED BOROMIR: Articulated Gondorian Captain in gilded black armor, White Tree, Great Shield & Broadsword!
    const grad = ctx.createRadialGradient(0, -34, 8, 0, -34, 68);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.4)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -34, 68, 0, Math.PI * 2);
    ctx.fill();

    // Articulated armored greaves
    drawLimb(ctx, -9, -14, -10 + stride * 7, 5, 7.5, '#252a36');
    drawLimb(ctx, 9, -14, 10 - stride * 7, 5, 7.5, '#252a36');

    // Billowing black Gondorian cloak
    const hem = Math.sin(time * 8) * 4.5;
    ctx.fillStyle = '#151922';
    ctx.strokeStyle = '#e0c068';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-20, -56);
    ctx.lineTo(20, -56);
    ctx.lineTo(28 + hem, 7);
    ctx.lineTo(-28 - hem, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted breastplate + Silver White Tree + Horn baldric
    ctx.fillStyle = flash ? '#ffffff' : chilled ? '#60a5fa' : '#242b38';
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-17, -56, 34, 42, 7);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, -42);
    ctx.moveTo(0, -33);
    ctx.lineTo(-7, -39);
    ctx.moveTo(0, -33);
    ctx.lineTo(7, -39);
    ctx.stroke();
    ctx.strokeStyle = '#e0c068';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-15, -52);
    ctx.lineTo(15, -18);
    ctx.stroke();

    // Head, auburn hair & Ring-corrupted golden eyes
    ctx.fillStyle = '#deb48e';
    ctx.strokeStyle = '#09090d';
    ctx.beginPath();
    ctx.arc(0, -68, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5c3b22';
    ctx.beginPath();
    ctx.arc(0, -71, 13.5, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -63, 10, 0.2, Math.PI - 0.2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-5, -70, 3.4, 2.8);
    ctx.fillRect(2, -70, 3.4, 2.8);

    // Articulated Weapon & Shield Arms
    ctx.save();
    ctx.translate(0, -38);
    ctx.rotate(b.angle + windup);
    drawLimb(ctx, 8, -8, 22, -6, 6.8, '#2d3545');
    drawLimb(ctx, 6, 10, 18, 16, 6.8, '#2d3545');
    // Broadsword
    ctx.fillStyle = '#e0c068';
    ctx.fillRect(19, -13, 4.5, 14);
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(23, -9);
    ctx.lineTo(54, -6);
    ctx.lineTo(23, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Great Shield
    ctx.fillStyle = '#1f2633';
    ctx.strokeStyle = '#e0c068';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(18, 18, 11, 17, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (b.bossId === 'nazgul') {
    // ALL NAZGÛL 100% IDENTICAL — multi-layered spectral wraith robes, armored forearms & glowing Morgul blade!
    const grad = ctx.createRadialGradient(0, -32, 6, 0, -32, 58);
    grad.addColorStop(0, 'rgba(66, 245, 209, 0.38)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -32, 58, 0, Math.PI * 2);
    ctx.fill();

    const w1 = Math.sin(time * 7 + b.seed) * 4.5;
    const w2 = Math.cos(time * 6 + b.seed) * 4.5;
    ctx.fillStyle = flash ? '#ffffff' : chilled ? '#3b82f6' : '#0f0f17';
    ctx.strokeStyle = '#38d9c0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(25, -20);
    ctx.lineTo(21 + w1, 12);
    ctx.lineTo(8, -1);
    ctx.lineTo(w2, 14);
    ctx.lineTo(-8, -1);
    ctx.lineTo(-21 - w1, 12);
    ctx.lineTo(-25, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner tattered cloak ribs
    ctx.strokeStyle = 'rgba(99, 255, 223, 0.25)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(-10, 4);
    ctx.moveTo(0, -52);
    ctx.lineTo(10, 4);
    ctx.stroke();

    // Hood void & piercing cyan eyes
    ctx.fillStyle = '#030305';
    ctx.beginPath();
    ctx.arc(0, -52, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#63ffdf';
    ctx.fillRect(-5, -54, 3.2, 3.2);
    ctx.fillRect(2, -54, 3.2, 3.2);

    // Jagged Ringwraith Iron Crown (identical on all Nazgûl!)
    ctx.strokeStyle = '#9aa5b5';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-11, -62);
    ctx.lineTo(-9, -76);
    ctx.lineTo(-3, -66);
    ctx.lineTo(0, -80);
    ctx.lineTo(3, -66);
    ctx.lineTo(9, -76);
    ctx.lineTo(11, -62);
    ctx.stroke();

    // Gauntleted armored wraith arms + rune-etched Morgul Blade
    ctx.save();
    ctx.translate(0, -30);
    ctx.rotate(b.angle + windup);
    drawLimb(ctx, 6, 0, 22, 0, 5.5, '#334155');
    ctx.fillStyle = '#7bf5e3';
    ctx.strokeStyle = '#09090d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(20, -3.5);
    ctx.lineTo(54, 0);
    ctx.lineTo(20, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (b.bossId === 'saruman') {
    // SARUMAN THE WHITE: Stately layered embroidered robes, articulated arms, Staff of Orthanc & Palantír flame!
    const grad = ctx.createRadialGradient(0, -34, 8, 0, -34, 68);
    grad.addColorStop(0, 'rgba(255, 164, 66, 0.36)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -34, 68, 0, Math.PI * 2);
    ctx.fill();

    const hem = Math.sin(time * 6) * 3.5;
    ctx.fillStyle = flash ? '#ffffff' : chilled ? '#93c5fd' : '#eef1f6';
    ctx.strokeStyle = '#0a090d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -58);
    ctx.lineTo(16, -58);
    ctx.lineTo(26 + hem, 8);
    ctx.lineTo(-26 - hem, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ornate golden stole & obsidian shoulders
    ctx.fillStyle = '#d4a146';
    ctx.fillRect(-5, -54, 10, 60);

    // Articulated Left Arm channeling blazing Palantír fire orb!
    drawLimb(ctx, -14, -46, -28, -32 + Math.sin(time * 8) * 3, 7, '#e2e8f0');
    ctx.fillStyle = '#ff7024';
    ctx.beginPath();
    ctx.arc(-32, -32, 7.5 + Math.sin(time * 12) * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Articulated Right Arm gripping towering Staff of Orthanc
    drawLimb(ctx, 14, -46, 26, -34, 7, '#e2e8f0');
    ctx.strokeStyle = '#18181f';
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(26, 6);
    ctx.lineTo(26, -78);
    ctx.stroke();
    ctx.fillStyle = '#ff8c2b';
    ctx.beginPath();
    ctx.arc(26, -82, 9 + Math.sin(time * 8) * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Head + long white hair & stern beard
    ctx.fillStyle = '#e8c9ad';
    ctx.strokeStyle = '#0a090d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -68, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-11, -61);
    ctx.lineTo(11, -61);
    ctx.lineTo(6.5, -35);
    ctx.lineTo(0, -29);
    ctx.lineTo(-6.5, -35);
    ctx.closePath();
    ctx.fill();
  } else if (b.bossId === 'sauron') {
    // SAURON, THE DARK LORD: Colossal fluted obsidian plate armor, roaring fiery cloak, armored limbs, ONE RING on left gauntlet & Great Mace!
    const grad = ctx.createRadialGradient(0, -48, 14, 0, -48, 98);
    grad.addColorStop(0, 'rgba(255, 80, 20, 0.5)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -48, 98, 0, Math.PI * 2);
    ctx.fill();

    // Articulated titanic armored legs
    drawLimb(ctx, -14, -18, -16 + stride * 8, 8, 11, '#1c1824');
    drawLimb(ctx, 14, -18, 16 - stride * 8, 8, 11, '#1c1824');

    // Roaring fiery crimson-black cloak
    const fWave = Math.sin(time * 9) * 6;
    ctx.fillStyle = 'rgba(175, 28, 14, 0.88)';
    ctx.beginPath();
    ctx.moveTo(-34, -76);
    ctx.lineTo(34, -76);
    ctx.lineTo(46 + fWave, 12);
    ctx.lineTo(-46 - fWave, 12);
    ctx.closePath();
    ctx.fill();

    // Fluted Obsidian Plate Torso
    ctx.fillStyle = flash ? '#ffffff' : chilled ? '#475569' : '#14111a';
    ctx.strokeStyle = '#ff5722';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-30, -82);
    ctx.lineTo(30, -82);
    ctx.lineTo(34, -12);
    ctx.lineTo(-34, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing molten armor veins
    ctx.strokeStyle = 'rgba(255, 120, 30, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -76);
    ctx.lineTo(0, -20);
    ctx.moveTo(-18, -62);
    ctx.lineTo(0, -46);
    ctx.lineTo(18, -62);
    ctx.stroke();

    // Jagged Spiked Pauldrons
    ctx.fillStyle = '#191521';
    ctx.strokeStyle = '#ff5722';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-28, -78);
    ctx.lineTo(-54, -96);
    ctx.lineTo(-24, -60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(28, -78);
    ctx.lineTo(54, -96);
    ctx.lineTo(24, -60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Left Armored Gauntlet bearing THE GLEAMING ONE RING!
    drawLimb(ctx, -28, -62, -44, -36 + Math.sin(time * 6) * 4, 10, '#1c1824');
    const ringGlow = b.ringState === 'casting' ? 14 : 6.5;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-45, -35, ringGlow, 0, Math.PI * 2);
    ctx.fill();

    // Iconic tall six-spiked Iron Crown Helm
    ctx.fillStyle = '#120f17';
    ctx.strokeStyle = '#ff5722';
    ctx.beginPath();
    ctx.moveTo(-16, -82);
    ctx.lineTo(-20, -114);
    ctx.lineTo(-9, -96);
    ctx.lineTo(0, -124);
    ctx.lineTo(9, -96);
    ctx.lineTo(20, -114);
    ctx.lineTo(16, -82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff951c';
    ctx.fillRect(-8, -90, 5.5, 3.2);
    ctx.fillRect(3, -90, 5.5, 3.2);

    // Right Armored Arm + Colossal Flanged Great Mace
    ctx.save();
    ctx.translate(26, -54);
    ctx.rotate(b.angle + windup);
    drawLimb(ctx, 0, 0, 22, 0, 10.5, '#1c1824');
    ctx.strokeStyle = '#33303d';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(70, 0);
    ctx.stroke();
    ctx.fillStyle = '#1f1c26';
    ctx.strokeStyle = '#ff6a1a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(70, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (b.state === 'windup') {
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -r * 2.9 - 24);
  }
  ctx.restore();

  // Boss Immune Hexagonal Arcane Barrier!
  if (bossShared && bossShared.immune) {
    const sp = 0.86 + 0.14 * Math.sin(time * 9);
    const rad = r * 1.72 * sp;
    ctx.save();
    ctx.translate(0, -38);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const ang = time * 1.4 + (k / 6) * Math.PI * 2;
      const hx = Math.cos(ang) * rad;
      const hy = Math.sin(ang) * rad;
      if (k === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
