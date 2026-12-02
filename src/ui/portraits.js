// Detailed Lord of the Rings stylized SVG character portraits

export function buildPortraitSVG(character) {
  const id = character.id;
  const p = character.palette;

  const defs = `
    <defs>
      <radialGradient id="pbg_${id}" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stop-color="${p.glow}" stop-opacity="0.42"/>
        <stop offset="55%" stop-color="#151926" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="#07080d" stop-opacity="1"/>
      </radialGradient>
      <clipPath id="clip_${id}">
        <circle cx="50" cy="50" r="46"/>
      </clipPath>
    </defs>
  `;

  let body = '';

  if (id === 'aragorn') {
    // Rugged Ranger of the North: dark wavy hair, short beard, weathered green cloak & Elven leaf clasp
    body = `
      <!-- Shoulders & weathered ranger cloak -->
      <path d="M10,98 Q18,64 50,62 Q82,64 90,98 Z" fill="#1e2d24" stroke="#08090d" stroke-width="2.5"/>
      <path d="M24,98 L33,66 L50,72 L67,66 L76,98 Z" fill="#1b1f26" stroke="#08090d" stroke-width="2"/>
      <!-- Elven leaf brooch -->
      <ellipse cx="34" cy="74" rx="5" ry="3.5" transform="rotate(-25 34 74)" fill="#4ade80" stroke="#e2e8f0" stroke-width="1.3"/>
      <!-- Long dark wavy ranger hair behind head -->
      <path d="M25,40 Q21,62 29,72 L71,72 Q79,62 75,40 Q72,16 50,15 Q28,16 25,40 Z" fill="#211813" stroke="#08090d" stroke-width="2.2"/>
      <!-- Neck -->
      <rect x="43" y="56" width="14" height="14" rx="4" fill="#cfa37e"/>
      <!-- Face -->
      <path d="M33,35 Q33,60 50,62 Q67,60 67,35 Q67,22 50,22 Q33,22 33,35 Z" fill="#dfb58e" stroke="#08090d" stroke-width="2"/>
      <!-- Rugged short beard & mustache -->
      <path d="M35,48 Q38,63 50,64 Q62,63 65,48 Q61,55 50,55 Q39,55 35,48 Z" fill="#2b1f18" opacity="0.92"/>
      <path d="M42,50 Q50,47 58,50 Q54,53 50,52 Q46,53 42,50 Z" fill="#241913"/>
      <!-- Wavy hair bangs -->
      <path d="M28,36 Q33,20 50,19 Q67,20 72,36 Q63,27 52,29 Q40,26 28,36 Z" fill="#261c16" stroke="#08090d" stroke-width="1.8"/>
      <!-- Determined grey-blue eyes & brows -->
      <path d="M38,37 L46,38" stroke="#1c1410" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M54,38 L62,37" stroke="#1c1410" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="42" cy="41" r="2" fill="#1e293b"/>
      <circle cx="58" cy="41" r="2" fill="#1e293b"/>
      <circle cx="42.6" cy="40.4" r="0.6" fill="#fff"/>
      <circle cx="58.6" cy="40.4" r="0.6" fill="#fff"/>
      <!-- Evenstar silver glint on chest -->
      <polygon points="50,74 52,79 57,80 52,82 50,87 48,82 43,80 48,79" fill="#e0f2fe" opacity="0.9"/>
    `;
  } else if (id === 'legolas') {
    // Fair Elven Prince: pointed ears, long flowing platinum-blonde hair with braids, quiver arrows, green & gold tunic
    body = `
      <!-- Quiver arrows behind shoulder -->
      <line x1="68" y1="68" x2="82" y2="24" stroke="#8c6239" stroke-width="3"/>
      <polygon points="82,24 77,31 85,33" fill="#e2e8f0"/>
      <line x1="73" y1="70" x2="88" y2="30" stroke="#8c6239" stroke-width="3"/>
      <polygon points="88,30 83,37 90,39" fill="#bbf7d0"/>
      <!-- Elven cloak & leaf-embroidered tunic -->
      <path d="M12,98 Q22,66 50,64 Q78,66 88,98 Z" fill="#2a5438" stroke="#08090d" stroke-width="2.4"/>
      <path d="M34,66 L50,78 L66,66" fill="none" stroke="#e2cc7b" stroke-width="2.4"/>
      <!-- Long flowing golden blonde hair -->
      <path d="M23,38 Q18,68 25,86 L75,86 Q82,68 77,38 Q75,14 50,14 Q25,14 23,38 Z" fill="#f3de8a" stroke="#08090d" stroke-width="2.2"/>
      <!-- Pointed Elven ears -->
      <polygon points="34,38 25,35 33,46" fill="#f2d9be" stroke="#08090d" stroke-width="1.6"/>
      <polygon points="66,38 75,35 67,46" fill="#f2d9be" stroke="#08090d" stroke-width="1.6"/>
      <!-- Fair angular face -->
      <path d="M34,34 Q35,58 50,61 Q65,58 66,34 Q66,22 50,22 Q34,22 34,34 Z" fill="#f5dec4" stroke="#08090d" stroke-width="1.9"/>
      <!-- Sleek parted blonde hair + fine braids -->
      <path d="M30,36 Q35,19 50,18 Q65,19 70,36 Q61,26 50,25 Q39,26 30,36 Z" fill="#fae9a6" stroke="#08090d" stroke-width="1.6"/>
      <path d="M31,34 Q30,52 33,66" fill="none" stroke="#d4b85b" stroke-width="2.5" stroke-dasharray="3 2"/>
      <path d="M69,34 Q70,52 67,66" fill="none" stroke="#d4b85b" stroke-width="2.5" stroke-dasharray="3 2"/>
      <!-- Piercing blue Elven eyes -->
      <path d="M39,37 L46,37.5" stroke="#b59845" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M54,37.5 L61,37" stroke="#b59845" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="42.5" cy="40.5" r="2.1" fill="#2563eb"/>
      <circle cx="57.5" cy="40.5" r="2.1" fill="#2563eb"/>
      <circle cx="43.1" cy="39.9" r="0.7" fill="#fff"/>
      <circle cx="58.1" cy="39.9" r="0.7" fill="#fff"/>
      <path d="M46,52 Q50,54 54,52" fill="none" stroke="#b58367" stroke-width="1.5" stroke-linecap="round"/>
    `;
  } else if (id === 'gimli') {
    // Stout Dwarf Lord: ornate engraved iron/bronze helmet, noseguard, fiery braided red beard with gold clasps
    body = `
      <!-- Broad armored shoulders & crimson cloak -->
      <path d="M6,98 Q14,62 50,60 Q86,62 94,98 Z" fill="#73241f" stroke="#08090d" stroke-width="2.6"/>
      <path d="M18,98 Q26,68 50,68 Q74,68 82,98 Z" fill="#4a382d" stroke="#dca147" stroke-width="2"/>
      <!-- Face -->
      <circle cx="50" cy="43" r="18" fill="#e0ad86" stroke="#08090d" stroke-width="2"/>
      <!-- Thick fiery-red braided beard & mustache -->
      <path d="M27,48 Q24,78 40,86 L50,91 L60,86 Q76,78 73,48 Q62,56 50,55 Q38,56 27,48 Z" fill="#b8421a" stroke="#08090d" stroke-width="2.2"/>
      <path d="M35,51 Q50,45 65,51 Q60,57 50,54 Q40,57 35,51 Z" fill="#cf5022" stroke="#08090d" stroke-width="1.5"/>
      <!-- Gold beard clasps -->
      <rect x="37" y="72" width="7" height="4" rx="1" fill="#facc15" stroke="#08090d" stroke-width="1"/>
      <rect x="56" y="72" width="7" height="4" rx="1" fill="#facc15" stroke="#08090d" stroke-width="1"/>
      <!-- Ornate Dwarven Helmet with brow band & noseguard -->
      <path d="M27,36 Q29,13 50,12 Q71,13 73,36 Z" fill="#7c8794" stroke="#08090d" stroke-width="2.4"/>
      <path d="M26,34 L74,34 L72,40 L28,40 Z" fill="#d99b38" stroke="#08090d" stroke-width="1.8"/>
      <!-- Helmet noseguard & center ridge -->
      <path d="M47,14 L53,14 L52,47 L48,47 Z" fill="#d99b38" stroke="#08090d" stroke-width="1.6"/>
      <!-- Fierce eyes beneath bushy red brows -->
      <circle cx="40" cy="43" r="2.2" fill="#1e1b18"/>
      <circle cx="60" cy="43" r="2.2" fill="#1e1b18"/>
      <circle cx="40.6" cy="42.3" r="0.7" fill="#fff"/>
      <circle cx="60.6" cy="42.3" r="0.7" fill="#fff"/>
    `;
  } else if (id === 'gandalf') {
    // Gandalf: iconic wide-brimmed pointed wizard hat, flowing silver-white hair & long beard, glowing Narya aura
    body = `
      <!-- Radiant golden Secret Fire glow behind -->
      <circle cx="50" cy="46" r="34" fill="#ffe082" opacity="0.16"/>
      <!-- White/Grey robes -->
      <path d="M10,98 Q20,64 50,62 Q80,64 90,98 Z" fill="#cbd5e1" stroke="#08090d" stroke-width="2.4"/>
      <path d="M32,64 L50,98 L68,64" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.8"/>
      <!-- Long flowing silver-white hair -->
      <path d="M24,42 Q20,66 28,80 L72,80 Q80,66 76,42 Z" fill="#e5eaf0" stroke="#08090d" stroke-width="2"/>
      <!-- Face -->
      <path d="M35,36 Q35,58 50,60 Q65,58 65,36 Z" fill="#ecd0b6" stroke="#08090d" stroke-width="1.8"/>
      <!-- Long majestic wizard beard -->
      <path d="M33,48 Q35,78 50,90 Q65,78 67,48 Q58,56 50,55 Q42,56 33,48 Z" fill="#f8fafc" stroke="#08090d" stroke-width="2"/>
      <path d="M38,49 Q50,46 62,49 Q57,54 50,52 Q43,54 38,49 Z" fill="#ffffff"/>
      <!-- Bushy brows & wise twinkling eyes -->
      <path d="M37,39 L46,41" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/>
      <path d="M54,41 L63,39" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/>
      <circle cx="42" cy="43" r="2" fill="#1e293b"/>
      <circle cx="58" cy="43" r="2" fill="#1e293b"/>
      <circle cx="42.6" cy="42.4" r="0.7" fill="#fef08a"/>
      <circle cx="58.6" cy="42.4" r="0.7" fill="#fef08a"/>
      <!-- Iconic pointed wizard hat -->
      <ellipse cx="50" cy="34" rx="34" ry="8.5" fill="#475569" stroke="#08090d" stroke-width="2.2"/>
      <path d="M31,32 L48,5 L69,32 Q50,37 31,32 Z" fill="#64748b" stroke="#08090d" stroke-width="2.2"/>
      <path d="M32,31 Q50,36 68,31" fill="none" stroke="#fde047" stroke-width="2" opacity="0.75"/>
    `;
  } else if (id === 'galadriel') {
    // Lady of Lothlórien: luminous spun-gold hair, delicate silver Mithril crown, Nenya starlight aura
    body = `
      <!-- Luminous Nenya halo -->
      <circle cx="50" cy="42" r="32" fill="#a6f0ff" opacity="0.22"/>
      <!-- Pearl-white gossamer gown -->
      <path d="M14,98 Q24,66 50,64 Q76,66 86,98 Z" fill="#eef4fa" stroke="#93c5fd" stroke-width="2"/>
      <!-- Cascading spun-gold hair -->
      <path d="M22,38 Q16,72 24,94 L76,94 Q84,72 78,38 Q76,14 50,14 Q24,14 22,38 Z" fill="#f7e396" stroke="#b5943c" stroke-width="2"/>
      <!-- Graceful Elven face -->
      <path d="M35,34 Q35,58 50,61 Q65,58 65,34 Q65,22 50,22 Q35,22 35,34 Z" fill="#faeadc" stroke="#08090d" stroke-width="1.6"/>
      <!-- Soft golden waves framing cheeks -->
      <path d="M31,38 Q35,20 50,19 Q65,20 69,38 Q60,26 50,25 Q40,26 31,38 Z" fill="#fcf0b8"/>
      <!-- Intricate Silver Circlet Crown -->
      <path d="M33,26 Q50,18 67,26" fill="none" stroke="#e0f2fe" stroke-width="2.8"/>
      <polygon points="50,14 53,21 50,24 47,21" fill="#ffffff" stroke="#7dd3fc" stroke-width="1.2"/>
      <!-- Radiant starlit eyes -->
      <circle cx="42.5" cy="40" r="2.2" fill="#38bdf8"/>
      <circle cx="57.5" cy="40" r="2.2" fill="#38bdf8"/>
      <circle cx="43.1" cy="39.3" r="0.8" fill="#fff"/>
      <circle cx="58.1" cy="39.3" r="0.8" fill="#fff"/>
      <path d="M46,51 Q50,53 54,51" fill="none" stroke="#c98a7c" stroke-width="1.5" stroke-linecap="round"/>
    `;
  } else if (id === 'boromir') {
    // Captain of Gondor: auburn shoulder-length hair & beard, black Gondorian surcoat with White Tree, Horn strap
    body = `
      <!-- Broad Gondorian dark cloak & black surcoat -->
      <path d="M8,98 Q18,62 50,60 Q82,62 92,98 Z" fill="#1f242e" stroke="#08090d" stroke-width="2.5"/>
      <!-- Silver White Tree emblem on chest -->
      <line x1="50" y1="88" x2="50" y2="74" stroke="#e2e8f0" stroke-width="2"/>
      <path d="M50,78 L43,73 M50,78 L57,73 M50,82 L44,79 M50,82 L56,79" stroke="#e2e8f0" stroke-width="1.5"/>
      <!-- Horn of Gondor brass-trimmed baldric strap -->
      <line x1="28" y1="64" x2="72" y2="96" stroke="#854d0e" stroke-width="5"/>
      <line x1="28" y1="64" x2="72" y2="96" stroke="#facc15" stroke-width="1.2" stroke-dasharray="4 4"/>
      <!-- Auburn-brown wavy hair -->
      <path d="M25,40 Q21,62 29,72 L71,72 Q79,62 75,40 Q73,16 50,15 Q27,16 25,40 Z" fill="#5e3a21" stroke="#08090d" stroke-width="2.2"/>
      <!-- Strong jaw & noble face -->
      <path d="M33,34 Q33,59 50,62 Q67,59 67,34 Q67,22 50,22 Q33,22 33,34 Z" fill="#deb48e" stroke="#08090d" stroke-width="2"/>
      <!-- Neat Gondorian beard -->
      <path d="M35,48 Q38,63 50,64 Q62,63 65,48 Q60,55 50,55 Q40,55 35,48 Z" fill="#52321b"/>
      <path d="M41,49 Q50,46 59,49 Q55,53 50,51 Q45,53 41,49 Z" fill="#472b17"/>
      <path d="M29,35 Q34,20 50,19 Q66,20 71,35 Q61,27 50,27 Q39,27 29,35 Z" fill="#6b4226" stroke="#08090d" stroke-width="1.7"/>
      <circle cx="42" cy="40.5" r="2" fill="#1e293b"/>
      <circle cx="58" cy="40.5" r="2" fill="#1e293b"/>
      <circle cx="42.6" cy="39.9" r="0.6" fill="#fff"/>
      <circle cx="58.6" cy="39.9" r="0.6" fill="#fff"/>
    `;
  } else {
    // Isildur: Ancient Númenórean High King in dark steel-gold winged crown, royal cape, gleaming Narsil hilt
    body = `
      <!-- Narsil golden crossguard behind shoulder -->
      <line x1="72" y1="68" x2="84" y2="26" stroke="#f5dca4" stroke-width="4"/>
      <line x1="68" y1="42" x2="86" y2="48" stroke="#e8b954" stroke-width="4" stroke-linecap="round"/>
      <!-- Royal dark plate armor & crimson-trimmed cloak -->
      <path d="M10,98 Q18,62 50,60 Q82,62 90,98 Z" fill="#1e1b2e" stroke="#e8b954" stroke-width="2.2"/>
      <path d="M32,64 L50,76 L68,64" fill="none" stroke="#e8b954" stroke-width="2.5"/>
      <!-- Dark royal hair -->
      <path d="M26,40 Q23,60 30,70 L70,70 Q77,60 74,40 Q72,18 50,18 Q28,18 26,40 Z" fill="#1a171f" stroke="#08090d" stroke-width="2"/>
      <!-- Face -->
      <path d="M34,34 Q34,59 50,62 Q66,59 66,34 Q66,22 50,22 Q34,22 34,34 Z" fill="#dfba98" stroke="#08090d" stroke-width="2"/>
      <!-- Stern Kingly beard -->
      <path d="M36,48 Q39,63 50,64 Q61,63 64,48 Q58,55 50,55 Q42,55 36,48 Z" fill="#1e1a24"/>
      <!-- Tall Winged Crown of Gondor & Arnor -->
      <path d="M30,30 L33,12 L42,22 L50,8 L58,22 L67,12 L70,30 Z" fill="#e8b954" stroke="#08090d" stroke-width="2"/>
      <circle cx="50" cy="23" r="2.6" fill="#62f2b0"/>
      <!-- Fierce eyes -->
      <circle cx="42" cy="40.5" r="2" fill="#0f172a"/>
      <circle cx="58" cy="40.5" r="2" fill="#0f172a"/>
      <circle cx="42.6" cy="39.9" r="0.6" fill="#62f2b0"/>
      <circle cx="58.6" cy="39.9" r="0.6" fill="#62f2b0"/>
    `;
  }

  return `<svg class="portrait-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    ${defs}
    <circle cx="50" cy="50" r="47" fill="url(#pbg_${id})"/>
    <g clip-path="url(#clip_${id})">${body}</g>
    <circle cx="50" cy="50" r="47" fill="none" stroke="${p.accent}" stroke-width="3.5"/>
    <circle cx="50" cy="50" r="43" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1"/>
  </svg>`;
}
