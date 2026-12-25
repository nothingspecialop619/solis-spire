// 12 Full-Length Chapters for SOLIS: The Sunlit Spire (35-60+ min campaign!)
// Chapters 1-4 are handcrafted; Chapters 5-12 are long multi-gauntlet biomes with new bosses.

function buildExtendedChapter(spec) {
  const { id, title, subtitle, skyTop, skyMid, skyBot, sunColor, farHill, midHill, nearHill, stone, stoneDark, grass, grassLight, petal, accent, fog, bossName, bossColor, segments, bossHp, bossDmg, spread, bellsCount } = spec;
  const platforms = [{ x: -120, y: 470, w: 500, h: 250, grass: true }];
  const spikes = [];
  const pendulums = [];
  const boulders = [];
  const secrets = [];
  const lanterns = [];
  const bells = [];
  const echoes = [];
  const relics = [];
  const enemies = [];
  const pots = [{ x: 280, y: 454 }, { x: 318, y: 454 }];
  const coins = [];
  const npcs = [];

  let cx = 380;
  let bellMade = 0;
  let echo1Made = false;
  let relicMade = false;

  for (let i = 0; i < segments; i++) {
    const gap = 82 + ((i * 17 + id * 13) % 48);
    cx += gap;
    const isMoving = i % 4 === 2;
    const isCrumble = i % 3 === 1;
    const pw = isMoving ? 210 : isCrumble ? 220 : 350 + ((i * 41) % 140);
    const py = 385 + (((i * 29 + id * 11) % 4) * 24);

    platforms.push({
      x: cx,
      y: py,
      w: pw,
      h: isMoving || isCrumble ? 26 : 290,
      grass: true,
      moving: isMoving ? { dx: 68, speed: 1.2 + (id * 0.06) } : undefined,
      crumble: isCrumble || undefined,
    });

    // Optional upper ledge with coin arc / echo / relic
    if (i % 2 === 0 && !isMoving) {
      const uy = Math.max(255, py - 115);
      platforms.push({ x: cx + 60, y: uy, w: 170, h: 24, grass: true });
      coins.push({ x: cx + 100, y: uy - 34 }, { x: cx + 145, y: uy - 34 }, { x: cx + 190, y: uy - 34 });
      if (!echo1Made && i >= 2) {
        echo1Made = true;
        echoes.push({ id: `e${id}_1`, x: cx + 145, y: uy - 38, text: `“Realm ${id}: ${subtitle} — press forward where the dawn thins.”` });
      }
      if (!relicMade && i >= Math.floor(segments / 2)) {
        relicMade = true;
        relics.push({ id: `r${id}_1`, x: cx + 145, y: uy - 38, name: `${title.split(' ')[0]} Sigil` });
      }
    }

    // Lantern grapple chain over wider gaps
    lanterns.push({ x: cx - gap * 0.5, y: Math.min(315, py - 115) });

    // Hazards escalate by chapter
    if (!isMoving && !isCrumble && pw >= 340) {
      spikes.push({ x: cx + Math.floor(pw * 0.42), y: py - 16, w: 64 });
      if (i % 2 === 1) pendulums.push({ x: cx + Math.floor(pw * 0.55), y: 155, len: 190, amp: 0.78, spd: 2.2 + id * 0.14 });
      if (i % 2 === 0 && id >= 5) boulders.push({ x: cx + pw - 70, y: py - 16, minX: cx + 25, maxX: cx + pw - 30, vx: -(165 + id * 11) });
      pots.push({ x: cx + 52, y: py - 16 });
    }

    // Spread bells evenly across the long chapter
    if (bellMade < bellsCount && (i === Math.floor(((bellMade + 1) * segments) / (bellsCount + 1)))) {
      bellMade += 1;
      bells.push({ id: `b${id}_${bellMade}`, x: cx + Math.floor(pw * 0.5), y: py - 50 });
    }

    // Secret wall alcove once per chapter
    if (i === 3 && !isMoving && !isCrumble) {
      secrets.push({ x: cx + pw - 86, y: py - 110, w: 72, h: 110, hint: 'Cracked stone shimmers...' });
      echoes.push({ id: `e${id}_2`, x: cx + pw - 50, y: py - 52, text: `“Hidden behind ${title}'s stone lies the pulse of the Spire.”` });
    }

    // Enemies on most segments
    if (!isMoving) {
      const kind = i % 3 === 0 ? 'wisp' : i % 3 === 1 ? 'husk' : 'keeper';
      enemies.push({
        kind,
        x: cx + Math.floor(pw * 0.65),
        y: kind === 'wisp' ? py - 88 : py - 24,
        minX: cx + 24,
        maxX: cx + pw - 24,
        hp: 58 + id * 11 + (kind === 'keeper' ? 24 : 0),
        maxHp: 58 + id * 11 + (kind === 'keeper' ? 24 : 0),
        dmg: 18 + Math.floor(id * 1.4),
      });
    }

    cx += pw;
  }

  // Ensure exact bell count
  while (bellMade < bellsCount) {
    bellMade += 1;
    bells.push({ id: `b${id}_${bellMade}`, x: cx - 120 - bellMade * 60, y: 390 });
  }

  // Grand Boss Sanctuary Terrace
  cx += 95;
  platforms.push({ x: cx, y: 455, w: 960, h: 260, grass: true });
  spikes.push({ x: cx + 240, y: 439, w: 64 }, { x: cx + 620, y: 439, w: 64 });
  if (id >= 7) pendulums.push({ x: cx + 460, y: 120, len: 210, amp: 0.78, spd: 2.8 });
  lanterns.push({ x: cx - 45, y: 310 }, { x: cx + 320, y: 265 }, { x: cx + 600, y: 265 });
  coins.push({ x: cx + 320, y: 225 }, { x: cx + 460, y: 210 }, { x: cx + 600, y: 225 });

  const boss = {
    name: bossName,
    x: cx + 580, y: 390, minX: cx + 60, maxX: cx + 820,
    hp: bossHp, maxHp: bossHp, dmg: bossDmg, color: bossColor, groundY: 455, spread,
  };

  npcs.push({
    x: 200, y: 470, name: 'Spire Pilgrim', color: accent,
    lines: [
      `${title} stretches long ahead — ${bellsCount} bells sleep along the ridge.`,
      `Defeat ${bossName} in the east sanctuary to break the seal.`,
    ],
  });

  return {
    id, title, subtitle, mission: `Ring ${bellsCount} Bells & Defeat ${bossName}`,
    skyTop, skyMid, skyBot, sunColor, sunX: 0.65, sunY: 0.28,
    farHill, midHill, nearHill, stone, stoneDark, grass, grassLight, petal, accent, fog,
    width: cx + 1020,
    platforms, spikes, pendulums, boulders, secrets, lanterns, bells, echoes, relics, npcs, enemies, boss, pots, coins,
    gateX: cx + 885, gateY: 455,
  };
}

const CORE_CHAPTERS = [
  {
    id: 1, title: 'Dawn Terraces', subtitle: 'Threat: Spike Brambles • Rolling Ember Orbs',
    mission: 'Ring 2 Bells & Defeat The Moss Brute',
    skyTop: '#A8CDE0', skyMid: '#F5DFC2', skyBot: '#F2B886', sunColor: '#FFF5D6', sunX: 0.72, sunY: 0.24,
    farHill: '#C9B2A8', midHill: '#978A88', nearHill: '#635D5B', stone: '#8B7968', stoneDark: '#5A4A3D',
    grass: '#699468', grassLight: '#8FBC84', petal: '#FDE8E1', accent: '#E8A838', fog: 'rgba(255, 232, 198, 0.28)',
    width: 3450,
    platforms: [
      { x: -120, y: 470, w: 620, h: 240, grass: true },
      { x: 560, y: 430, w: 280, h: 280, grass: true },
      { x: 640, y: 305, w: 190, h: 26, grass: true },
      { x: 920, y: 455, w: 360, h: 260, grass: true },
      { x: 1360, y: 400, w: 240, h: 310, grass: true },
      { x: 1620, y: 245, w: 46, h: 215, wall: true },
      { x: 1710, y: 315, w: 320, h: 400, grass: true },
      { x: 2130, y: 410, w: 360, h: 300, grass: true },
      { x: 2560, y: 445, w: 880, h: 260, grass: true },
    ],
    spikes: [{ x: 1020, y: 439, w: 64 }, { x: 2210, y: 394, w: 64 }],
    pendulums: [],
    boulders: [{ x: 1240, y: 439, minX: 960, maxX: 1260, vx: -155 }],
    secrets: [{ x: 750, y: 320, w: 72, h: 110, hint: 'Cracked moss stone hides a quiet breath...' }],
    lanterns: [{ x: 860, y: 310 }, { x: 1300, y: 295 }, { x: 2070, y: 265 }, { x: 2505, y: 305 }],
    bells: [{ id: 'b1_1', x: 1140, y: 405 }, { id: 'b1_2', x: 2370, y: 360 }],
    echoes: [
      { id: 'e1_1', x: 730, y: 268, text: '“Stomp spirits from above like falling sunlight to bounce higher!”' },
      { id: 'e1_2', x: 785, y: 385, text: '“Behind cracked stone, the wind remembers names we forgot to speak.”' },
      { id: 'e1_3', x: 1860, y: 275, text: '“Press [W] near a floating lantern—let golden light pull you across the sky.”' },
    ],
    relics: [{ id: 'r1_1', x: 1940, y: 275, name: 'Dawn Pebble' }],
    npcs: [{ x: 320, y: 470, name: 'The Cartographer', color: '#C85A3A', lines: ['Ring BOTH bells and defeat The Moss Brute to open the Sun Gate.', 'Land on spirits to stomp-bounce, or slash [A] on white flashes!'] }],
    enemies: [
      { kind: 'wisp', x: 1090, y: 385, minX: 940, maxX: 1240, hp: 46, maxHp: 46, dmg: 16 },
      { kind: 'husk', x: 1470, y: 380, minX: 1380, maxX: 1580, hp: 58, maxHp: 58, dmg: 18 },
      { kind: 'husk', x: 2300, y: 388, minX: 2160, maxX: 2460, hp: 62, maxHp: 62, dmg: 18 },
    ],
    boss: { name: 'The Moss Brute', x: 3020, y: 390, minX: 2630, maxX: 3250, hp: 165, maxHp: 165, dmg: 20, color: '#5E8A6E', groundY: 445, spread: 1 },
    pots: [{ x: 450, y: 454 }, { x: 484, y: 454 }, { x: 1000, y: 439 }, { x: 2190, y: 394 }],
    coins: [{ x: 600, y: 380 }, { x: 635, y: 355 }, { x: 670, y: 380 }, { x: 1280, y: 240 }, { x: 1810, y: 265 }, { x: 2480, y: 265 }],
    gateX: 3320, gateY: 445,
  },
  {
    id: 2, title: 'Windmill Gardens', subtitle: 'Threat: Pendulum Blades • Crumbling Stone',
    mission: 'Ring 2 Bells & Defeat The Gale Weaver',
    skyTop: '#9ECAE3', skyMid: '#DCEFF5', skyBot: '#F7E7C8', sunColor: '#FFFDF0', sunX: 0.35, sunY: 0.22,
    farHill: '#A4C3C7', midHill: '#749C92', nearHill: '#4A6E5C', stone: '#A89B84', stoneDark: '#6E6352',
    grass: '#598D68', grassLight: '#82B986', petal: '#FFDCE5', accent: '#E07A5F', fog: 'rgba(220, 245, 240, 0.24)',
    width: 3680,
    platforms: [
      { x: -120, y: 465, w: 540, h: 250, grass: true },
      { x: 520, y: 385, w: 220, h: 26, grass: true, moving: { dx: 60, speed: 1.35 } },
      { x: 860, y: 430, w: 340, h: 280, grass: true },
      { x: 1310, y: 345, w: 180, h: 26, grass: true, crumble: true },
      { x: 1620, y: 455, w: 360, h: 260, grass: true },
      { x: 1710, y: 320, w: 190, h: 26, grass: true },
      { x: 2090, y: 380, w: 220, h: 26, grass: true, crumble: true },
      { x: 2420, y: 430, w: 280, h: 280, grass: true },
      { x: 2780, y: 440, w: 880, h: 270, grass: true },
    ],
    spikes: [{ x: 960, y: 414, w: 64 }, { x: 1740, y: 439, w: 64 }, { x: 2520, y: 414, w: 64 }],
    pendulums: [{ x: 1090, y: 180, len: 185, amp: 0.72, spd: 2.3 }, { x: 1830, y: 170, len: 195, amp: 0.75, spd: 2.5 }],
    boulders: [{ x: 2660, y: 414, minX: 2450, maxX: 2680, vx: -180 }],
    secrets: [{ x: 1890, y: 345, w: 72, h: 110, hint: 'Petals drift behind the garden wall...' }],
    lanterns: [{ x: 465, y: 300 }, { x: 800, y: 275 }, { x: 1255, y: 245 }, { x: 1580, y: 260 }, { x: 2030, y: 250 }, { x: 2370, y: 260 }, { x: 2720, y: 270 }],
    bells: [{ id: 'b2_1', x: 1020, y: 380 }, { id: 'b2_2', x: 2490, y: 380 }],
    echoes: [
      { id: 'e2_1', x: 1400, y: 305, text: '“Crumbling ledges tremble beneath hesitation—keep moving with the breeze.”' },
      { id: 'e2_2', x: 1925, y: 410, text: '“When an ink spirit flashes white—strike once to deflect its spark.”' },
    ],
    relics: [{ id: 'r2_1', x: 1805, y: 280, name: 'Windmill Vane' }],
    npcs: [{ x: 240, y: 465, name: 'The Weaver', color: '#5E8A6E', lines: ['Swinging blades guard these terraces, and loose stones drop fast!', 'Defeat The Gale Weaver beyond the bridge to advance.'] }],
    enemies: [
      { kind: 'wisp', x: 980, y: 340, minX: 890, maxX: 1160, hp: 58, maxHp: 58, dmg: 18 },
      { kind: 'husk', x: 1700, y: 432, minX: 1640, maxX: 1940, hp: 78, maxHp: 78, dmg: 20 },
      { kind: 'keeper', x: 2560, y: 405, minX: 2440, maxX: 2680, hp: 90, maxHp: 90, dmg: 22 },
      { kind: 'wisp', x: 2920, y: 325, minX: 2820, maxX: 3120, hp: 62, maxHp: 62, dmg: 18 },
    ],
    boss: { name: 'The Gale Weaver', x: 3280, y: 385, minX: 2860, maxX: 3480, hp: 235, maxHp: 235, dmg: 22, color: '#E07A5F', groundY: 440, spread: 2 },
    pots: [{ x: 350, y: 449 }, { x: 900, y: 414 }, { x: 1660, y: 439 }, { x: 2830, y: 424 }],
    coins: [{ x: 580, y: 335 }, { x: 1350, y: 295 }, { x: 2150, y: 325 }, { x: 2710, y: 230 }],
    gateX: 3540, gateY: 440,
  },
  {
    id: 3, title: 'Amber Belltowers', subtitle: 'Threat: Sun-Beams • Boulders • Pendulums',
    mission: 'Ring 3 Bells & Defeat The Brass Sentinel',
    skyTop: '#56648B', skyMid: '#C97C63', skyBot: '#F7C98F', sunColor: '#FFE5B4', sunX: 0.62, sunY: 0.36,
    farHill: '#7C535A', midHill: '#573B47', nearHill: '#392836', stone: '#8C624A', stoneDark: '#523426',
    grass: '#8A7E44', grassLight: '#B8A85B', petal: '#FFE4A3', accent: '#F2B857', fog: 'rgba(247, 196, 130, 0.25)',
    width: 3820,
    platforms: [
      { x: -120, y: 470, w: 540, h: 250, grass: true },
      { x: 510, y: 410, w: 230, h: 300, grass: true },
      { x: 830, y: 345, w: 220, h: 26, grass: true, crumble: true },
      { x: 1140, y: 455, w: 360, h: 260, grass: true },
      { x: 1580, y: 375, w: 220, h: 26, grass: true, moving: { dx: 70, speed: 1.5 } },
      { x: 1920, y: 425, w: 340, h: 290, grass: true },
      { x: 2340, y: 325, w: 210, h: 26, grass: true, crumble: true },
      { x: 2640, y: 450, w: 220, h: 260, grass: true },
      { x: 2920, y: 440, w: 880, h: 280, grass: true },
    ],
    spikes: [{ x: 1210, y: 439, w: 64 }, { x: 2020, y: 409, w: 64 }, { x: 2700, y: 434, w: 64 }],
    pendulums: [{ x: 1350, y: 175, len: 205, amp: 0.78, spd: 2.7 }, { x: 2150, y: 165, len: 190, amp: 0.78, spd: 2.9 }],
    boulders: [{ x: 1470, y: 439, minX: 1160, maxX: 1480, vx: -200 }, { x: 2230, y: 409, minX: 1940, maxX: 2240, vx: -210 }],
    secrets: [{ x: 1380, y: 345, w: 72, h: 110, hint: 'A warm chime hums inside this tower wall...' }],
    lanterns: [{ x: 465, y: 290 }, { x: 785, y: 255 }, { x: 1095, y: 270 }, { x: 1850, y: 250 }, { x: 2295, y: 225 }, { x: 2600, y: 255 }, { x: 2880, y: 290 }],
    bells: [{ id: 'b3_1', x: 940, y: 295 }, { id: 'b3_2', x: 2080, y: 375 }, { id: 'b3_3', x: 2445, y: 275 }],
    echoes: [{ id: 'e3_1', x: 1415, y: 410, text: '“Seven bells were hung to steady the turning of dusk into morning.”' }],
    relics: [{ id: 'r3_1', x: 2445, y: 290, name: 'Amber Clapper' }],
    npcs: [{ x: 240, y: 470, name: 'The Bellmaker', color: '#E8A838', lines: ['Ring all THREE brass bells and topple The Brass Sentinel!'] }],
    enemies: [
      { kind: 'keeper', x: 1270, y: 425, minX: 1170, maxX: 1450, hp: 98, maxHp: 98, dmg: 22 },
      { kind: 'wisp', x: 2040, y: 325, minX: 1950, maxX: 2220, hp: 72, maxHp: 72, dmg: 20 },
      { kind: 'husk', x: 2720, y: 427, minX: 2660, maxX: 2840, hp: 92, maxHp: 92, dmg: 22 },
      { kind: 'keeper', x: 3060, y: 415, minX: 2950, maxX: 3320, hp: 105, maxHp: 105, dmg: 24 },
    ],
    boss: { name: 'The Brass Sentinel', x: 3420, y: 385, minX: 2980, maxX: 3620, hp: 310, maxHp: 310, dmg: 24, color: '#F2B857', groundY: 440, spread: 3 },
    pots: [{ x: 350, y: 454 }, { x: 560, y: 394 }, { x: 1980, y: 409 }, { x: 2990, y: 424 }],
    coins: [{ x: 600, y: 355 }, { x: 880, y: 295 }, { x: 1640, y: 315 }, { x: 2390, y: 275 }],
    gateX: 3680, gateY: 440,
  },
  {
    id: 4, title: 'Cloud Crown', subtitle: 'Threat: Storm & Eclipse Bell-Warden',
    mission: 'Defeat the Warden & Ring the Crown Bell',
    skyTop: '#24315A', skyMid: '#5E5888', skyBot: '#E8A87C', sunColor: '#FFF3D1', sunX: 0.5, sunY: 0.28,
    farHill: '#4A4E78', midHill: '#393E63', nearHill: '#262944', stone: '#8B899C', stoneDark: '#514F63',
    grass: '#6A8EA1', grassLight: '#9AC0D4', petal: '#FFF7E0', accent: '#F5CB76', fog: 'rgba(232, 168, 124, 0.22)',
    width: 2480,
    platforms: [
      { x: -120, y: 470, w: 560, h: 250, grass: true },
      { x: 540, y: 420, w: 220, h: 26, grass: true, crumble: true },
      { x: 860, y: 455, w: 1260, h: 260, grass: true },
      { x: 1020, y: 325, w: 180, h: 22, grass: true },
      { x: 1700, y: 325, w: 180, h: 22, grass: true },
    ],
    spikes: [{ x: 1280, y: 439, w: 64 }, { x: 1580, y: 439, w: 64 }],
    pendulums: [{ x: 1460, y: 120, len: 215, amp: 0.8, spd: 2.8 }],
    boulders: [],
    secrets: [{ x: 320, y: 360, w: 68, h: 110, hint: 'One last whisper before the Crown...' }],
    lanterns: [{ x: 485, y: 300 }, { x: 820, y: 290 }, { x: 1260, y: 250 }, { x: 1460, y: 220 }, { x: 1660, y: 250 }],
    bells: [{ id: 'b4_1', x: 1460, y: 405 }],
    echoes: [{ id: 'e4_1', x: 350, y: 415, text: '“Beyond the Crown, eight deeper realms wait for legends.”' }],
    relics: [{ id: 'r4_1', x: 1790, y: 285, name: 'Starlight Shard' }],
    npcs: [],
    enemies: [
      { kind: 'wisp', x: 1080, y: 285, minX: 980, maxX: 1220, hp: 75, maxHp: 75, dmg: 22 },
      { kind: 'wisp', x: 1760, y: 285, minX: 1660, maxX: 1900, hp: 75, maxHp: 75, dmg: 22 },
    ],
    boss: { name: 'Eclipse Bell-Warden', x: 1580, y: 380, minX: 920, maxX: 1980, hp: 390, maxHp: 390, dmg: 26, color: '#F5CB76', groundY: 455, spread: 4 },
    pots: [{ x: 930, y: 439 }, { x: 1940, y: 439 }],
    coins: [{ x: 580, y: 370 }, { x: 650, y: 370 }, { x: 1110, y: 265 }, { x: 1790, y: 265 }],
    gateX: 2010, gateY: 455,
  },
];

const EXTENDED_SPECS = [
  { id: 5,  title: 'Lotus Basin',       subtitle: 'Long flooded arches & mist stalks',     skyTop: '#1E5B5E', skyMid: '#68B0A0', skyBot: '#F2E5C4', sunColor: '#FFF8DE', farHill: '#39736F', midHill: '#25524F', nearHill: '#173836', stone: '#6B857F', stoneDark: '#3A4D4A', grass: '#3F8F6B', grassLight: '#76C99E', petal: '#FBCFE8', accent: '#34D399', fog: 'rgba(195,245,230,0.22)', bossName: 'Lotus Stalker',     bossColor: '#34D399', segments: 11, bossHp: 460, bossDmg: 27, spread: 4, bellsCount: 3 },
  { id: 6,  title: 'Monsoon Viaduct',   subtitle: 'Swept sky-bridges & falling stones',    skyTop: '#23354D', skyMid: '#4C6F94', skyBot: '#C7D8E8', sunColor: '#EFF6FF', farHill: '#39526D', midHill: '#26384E', nearHill: '#182433', stone: '#6E7F91', stoneDark: '#3D4A57', grass: '#4D7B73', grassLight: '#7AB0A6', petal: '#DBEAFE', accent: '#38BDF8', fog: 'rgba(200,225,255,0.24)', bossName: 'Monsoon Colossus',  bossColor: '#38BDF8', segments: 12, bossHp: 540, bossDmg: 29, spread: 4, bellsCount: 3 },
  { id: 7,  title: 'Saffron Canyon',    subtitle: 'Sun-scorched cliffs & ember rollers',   skyTop: '#6B2418', skyMid: '#C85A3A', skyBot: '#F7C98F', sunColor: '#FFE8B0', farHill: '#8F3C26', midHill: '#63281A', nearHill: '#3D1810', stone: '#A65B3A', stoneDark: '#5C2F1C', grass: '#B08A3A', grassLight: '#E3B962', petal: '#FFEDD5', accent: '#FBBF24', fog: 'rgba(255,200,150,0.24)', bossName: 'Canyon Warlord',    bossColor: '#F59E0B', segments: 13, bossHp: 640, bossDmg: 31, spread: 5, bellsCount: 4 },
  { id: 8,  title: 'Ivory Library',     subtitle: 'Endless silent halls & ink keepers',    skyTop: '#3E3654', skyMid: '#8A7AA0', skyBot: '#EDE4D3', sunColor: '#FFFDF5', farHill: '#665A7D', midHill: '#463D59', nearHill: '#2C2638', stone: '#B5AB99', stoneDark: '#6E6659', grass: '#748269', grassLight: '#A2B394', petal: '#F3E8FF', accent: '#C084FC', fog: 'rgba(240,232,250,0.24)', bossName: 'Ivory Keeper',      bossColor: '#C084FC', segments: 13, bossHp: 740, bossDmg: 33, spread: 5, bellsCount: 4 },
  { id: 9,  title: 'Tempest Ridges',    subtitle: 'High-gale pendulum gauntlets',          skyTop: '#163042', skyMid: '#2D6B82', skyBot: '#A8E0DE', sunColor: '#ECFEFF', farHill: '#245263', midHill: '#173B4A', nearHill: '#0F2730', stone: '#617C85', stoneDark: '#31444A', grass: '#478A82', grassLight: '#75C2B8', petal: '#CCFBF1', accent: '#2DD4BF', fog: 'rgba(180,240,235,0.22)', bossName: 'Tempest Drake',     bossColor: '#2DD4BF', segments: 14, bossHp: 850, bossDmg: 35, spread: 5, bellsCount: 4 },
  { id: 10, title: 'Crimson Belfry',    subtitle: 'Blood-moon dusk over brass spires',     skyTop: '#2B0D1F', skyMid: '#7D1D3F', skyBot: '#E8836B', sunColor: '#FFE4E6', farHill: '#57162E', midHill: '#3B0E1F', nearHill: '#240813', stone: '#7D4B53', stoneDark: '#47282D', grass: '#9C4D57', grassLight: '#CF727E', petal: '#FFE4E6', accent: '#FB7185', fog: 'rgba(255,180,190,0.22)', bossName: 'Crimson Cantor',    bossColor: '#FB7185', segments: 15, bossHp: 980, bossDmg: 37, spread: 5, bellsCount: 4 },
  { id: 11, title: 'Astral Causeway',   subtitle: 'Starlit floating monolith chains',      skyTop: '#0E1233', skyMid: '#312E81', skyBot: '#9333EA', sunColor: '#F5F3FF', farHill: '#1E1B4B', midHill: '#17153B', nearHill: '#0F0D26', stone: '#6366A1', stoneDark: '#33355E', grass: '#4F46E5', grassLight: '#818CF8', petal: '#E0E7FF', accent: '#A78BFA', fog: 'rgba(195,185,255,0.20)', bossName: 'Astral Sovereign',  bossColor: '#A78BFA', segments: 15, bossHp: 1120, bossDmg: 39, spread: 6, bellsCount: 5 },
  { id: 12, title: 'Solstice Zenith',   subtitle: 'Final Reckoning — SOLIS Prime',         skyTop: '#1A1038', skyMid: '#8B3A62', skyBot: '#F5CB76', sunColor: '#FFFBEB', farHill: '#4C254F', midHill: '#331A38', nearHill: '#1E0F24', stone: '#9E7D6E', stoneDark: '#574036', grass: '#C8923A', grassLight: '#FDE047', petal: '#FEF9C3', accent: '#FBBF24', fog: 'rgba(255,232,170,0.26)', bossName: 'Eclipse Prime',     bossColor: '#FDE047', segments: 16, bossHp: 1320, bossDmg: 42, spread: 6, bellsCount: 5 },
];

export const CHAPTERS = [...CORE_CHAPTERS, ...EXTENDED_SPECS.map(buildExtendedChapter)];
export const ALL_ECHOES = CHAPTERS.flatMap((c) => c.echoes.map((e) => ({ ...e, chapter: c.title })));
export const ALL_RELICS = CHAPTERS.flatMap((c) => c.relics.map((r) => ({ ...r, chapter: c.title })));
export const TOTAL_BELLS = CHAPTERS.reduce((a, c) => a + c.bells.length, 0);
