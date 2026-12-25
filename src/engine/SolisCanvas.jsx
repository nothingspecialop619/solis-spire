import React, { useEffect, useRef, useState, useCallback } from 'react';
import { CHAPTERS } from '../lib/worldData';
import { loadSave, writeSave } from '../lib/storage';
import { playSfx, startAmbientChimes, stopAmbientChimes } from '../lib/sound';

const W = 1120;
const H = 600;
const GRAV = 1480;

function makeScarf(x, y) {
  return Array.from({ length: 8 }, (_, i) => ({ x: x - i * 6, y: y - 8, ox: x - i * 6, oy: y - 8 }));
}

function cloneChapter(id) {
  const src = CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
  return {
    ...src,
    platforms: src.platforms.map((p) => ({ ...p, baseX: p.x, dx: 0 })),
    secrets: src.secrets.map((s) => ({ ...s, alpha: 1, discovered: false })),
    lanterns: src.lanterns.map((l) => ({ ...l, glow: 0 })),
    bells: src.bells.map((b) => ({ ...b, rung: false, swing: 0, swingV: 0 })),
    echoes: src.echoes.map((e) => ({ ...e, taken: false })),
    relics: src.relics.map((r) => ({ ...r, taken: false })),
    npcs: src.npcs.map((n) => ({ ...n })),
    enemies: src.enemies.map((e) => ({ ...e, vx: -42, flash: 0, telegraph: 0, atkCd: 1.8, stun: 0 })),
    boss: src.boss ? { ...src.boss, vx: -58, vy: 0, flash: 0, telegraph: 0, atkCd: 2.2, jumpCd: 4.5, groundY: 455 } : null,
    pots: src.pots.map((p) => ({ ...p, alive: true })),
  };
}

export function SolisCanvas({ mode = 'play', chapterId = 1, onChapterClear, onEcho, onHud, onExit, soundOn = true }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({ left: false, right: false });
  const soundRef = useRef(soundOn);
  const rafRef = useRef(null);
  const lastRef = useRef(0);
  soundRef.current = soundOn;

  const stateRef = useRef(null);
  const [banner, setBanner] = useState(null); // poetic floating lore quote
  const [victory, setVictory] = useState(false);

  const showBanner = useCallback((title, sub = '', ms = 3600) => {
    setBanner({ title, sub });
    setTimeout(() => setBanner((cur) => (cur?.title === title ? null : cur)), ms);
  }, []);

  const initWorld = useCallback((chId) => {
    const ch = cloneChapter(chId);
    const save = loadSave();
    // Mark previously collected echoes/relics softly
    for (const e of ch.echoes) if (save.echoesFound.includes(e.id)) e.taken = true;
    for (const r of ch.relics) if (save.relicsFound.includes(r.id)) r.taken = true;
    for (const b of ch.bells) if (save.bellsRung.includes(b.id)) b.rung = true;

    const grassBlades = [];
    for (const pl of ch.platforms) {
      if (!pl.grass) continue;
      for (let gx = pl.x + 8; gx < pl.x + pl.w - 8; gx += 11) {
        grassBlades.push({
          x: gx, y: pl.y, h: 9 + Math.random() * 11, lean: 0, p: Math.random() * Math.PI * 2, pl,
        });
      }
    }

    stateRef.current = {
      time: 0,
      ch,
      hero: {
        x: 150, y: (ch.platforms[0]?.y || 470) - 24,
        vx: 0, vy: 0, w: 24, h: 42, dir: 1,
        sx: 1, sy: 1, // squash & stretch
        onGround: false, coyote: 0, jumps: 2, wallSlide: 0,
        hp: 100, maxHp: 100, light: 100, maxLight: 100,
        invuln: 0.4, atkTimer: 0, atkCd: 0, combo: 0, comboReset: 0,
        dashTimer: 0, dashCd: 0, grappleLine: null,
        hitSet: new Set(),
        scarf: makeScarf(150, 446),
        anim: 0,
      },
      camX: 0,
      zoom: 1,
      shake: 0,
      hitstop: 0,
      sparks: [],
      orbs: [],
      rings: [],
      floaters: [],
      petals: Array.from({ length: 38 }, (_, i) => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: -28 - Math.random() * 34, vy: 18 + Math.random() * 24,
        r: 2.5 + Math.random() * 3, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 3, p: i,
      })),
      clouds: Array.from({ length: 7 }, (_, i) => ({
        x: (i * 220) % (W + 300) - 100, y: 55 + (i % 3) * 58,
        w: 150 + (i % 4) * 55, h: 36 + (i % 3) * 14, spd: 8 + (i % 3) * 5,
      })),
      grassBlades,
      ended: false,
      npcText: null,
    };
    setVictory(false);
    if (mode === 'play') showBanner(`Chapter ${ch.id} — ${ch.title}`, ch.subtitle, 3200);
  }, [mode, showBanner]);

  useEffect(() => {
    initWorld(chapterId);
  }, [chapterId, initWorld]);

  useEffect(() => {
    if (mode === 'play') startAmbientChimes(soundOn);
    return () => stopAmbientChimes();
  }, [mode, soundOn]);

  // Actions exposed to buttons & keyboard
  const doJump = useCallback(() => {
    const s = stateRef.current; if (!s || mode !== 'play') return;
    const h = s.hero;
    if (h.onGround || h.coyote > 0) {
      h.vy = -560; h.onGround = false; h.coyote = 0; h.jumps = 1;
      h.sx = 0.78; h.sy = 1.24;
      playSfx('jump', soundRef.current);
    } else if (h.wallSlide !== 0) {
      h.vy = -540; h.vx = -h.wallSlide * 360; h.dir = -h.wallSlide; h.jumps = 1;
      h.sx = 0.76; h.sy = 1.26;
      playSfx('walljump', soundRef.current);
    } else if (h.jumps > 0) {
      h.vy = -510; h.jumps -= 1;
      h.sx = 0.8; h.sy = 1.22;
      for (let i = 0; i < 8; i++) {
        s.sparks.push({ x: h.x + (Math.random() - 0.5) * 18, y: h.y + h.h / 2, vx: (Math.random() - 0.5) * 110, vy: 20 + Math.random() * 60, life: 0.35, r: 3.5, col: s.ch.sunColor });
      }
      playSfx('jump', soundRef.current);
    }
  }, [mode]);

  const doSlash = useCallback(() => {
    const s = stateRef.current; if (!s || mode !== 'play') return;
    const h = s.hero;
    if (h.atkCd > 0) return;
    h.combo = h.comboReset > 0 ? (h.combo % 3) + 1 : 1;
    h.comboReset = 0.7;
    h.atkTimer = 0.22;
    h.atkCd = 0.25;
    h.hitSet.clear();
    h.vx += h.dir * (h.combo === 3 ? 110 : 45);
    playSfx('slash', soundRef.current);

    // Parry deflect check against nearby enemy orbs!
    for (const o of s.orbs) {
      if (!o.friendly && Math.hypot(o.x - h.x, o.y - h.y) < 76) {
        o.friendly = true;
        o.vx = -o.vx * 1.45;
        o.vy = -o.vy * 1.45;
        s.hitstop = 0.08;
        s.shake = 9;
        h.light = Math.min(h.maxLight, h.light + 35);
        s.rings.push({ x: o.x, y: o.y, r: 10, maxR: 85, col: '#FFF5D6', life: 0.35 });
        s.floaters.push({ x: o.x, y: o.y - 20, txt: 'PARRY!', col: '#FFF5D6', life: 0.9 });
        const sv = loadSave(); writeSave({ ...sv, parries: (sv.parries || 0) + 1 });
        playSfx('parry', soundRef.current);
      }
    }
  }, [mode]);

  const doLanternDash = useCallback(() => {
    const s = stateRef.current; if (!s || mode !== 'play') return;
    const h = s.hero;
    if (h.dashCd > 0) return;

    // Find closest floating lantern in range for signature grapple dash!
    let bestL = null, bestD = 320;
    for (const l of s.ch.lanterns) {
      const d = Math.hypot(l.x - h.x, l.y - h.y);
      if (d < bestD && d > 36) { bestD = d; bestL = l; }
    }

    if (bestL) {
      const ang = Math.atan2(bestL.y - h.y, bestL.x - h.x);
      h.vx = Math.cos(ang) * 640;
      h.vy = Math.sin(ang) * 600 - 110;
      h.dir = bestL.x >= h.x ? 1 : -1;
      h.jumps = 1;
      h.dashTimer = 0.24;
      h.dashCd = 0.65;
      h.invuln = Math.max(h.invuln, 0.35);
      h.grappleLine = { x: bestL.x, y: bestL.y, life: 0.28 };
      bestL.glow = 1;
      s.rings.push({ x: bestL.x, y: bestL.y, r: 8, maxR: 60, col: '#FFE599', life: 0.35 });
      playSfx('lantern', soundRef.current);
    } else {
      h.dashTimer = 0.2;
      h.dashCd = 0.85;
      h.invuln = Math.max(h.invuln, 0.26);
      h.vx = h.dir * 580;
      h.vy = Math.min(0, h.vy * 0.2);
      h.sx = 1.28; h.sy = 0.78;
      playSfx('dash', soundRef.current);
    }
  }, [mode]);

  const doSunPulse = useCallback(() => {
    const s = stateRef.current; if (!s || mode !== 'play') return;
    const h = s.hero;
    if (h.light < 30) return;
    h.light -= 30;
    s.rings.push({ x: h.x, y: h.y, r: 16, maxR: 220, col: '#FFE8A3', life: 0.5 });
    s.shake = 7;
    playSfx('pulse', soundRef.current);

    // Reveal nearby secret walls permanently!
    for (const sec of s.ch.secrets) {
      if (Math.hypot(sec.x + sec.w / 2 - h.x, sec.y + sec.h / 2 - h.y) < 260) {
        sec.discovered = true;
      }
    }
    // Knock back & damage nearby ink spirits
    for (const e of s.ch.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - h.x, e.y - h.y) < 210) {
        e.hp -= 28; e.stun = 0.9; e.flash = 0.16;
        s.floaters.push({ x: e.x, y: e.y - 26, txt: '28', col: '#FFE8A3', life: 0.65 });
      }
    }
    if (s.ch.boss && s.ch.boss.hp > 0 && Math.hypot(s.ch.boss.x - h.x, s.ch.boss.y - h.y) < 220) {
      s.ch.boss.hp -= 26; s.ch.boss.flash = 0.18;
    }
  }, [mode]);

  const doHeal = useCallback(() => {
    const s = stateRef.current; if (!s || mode !== 'play') return;
    const h = s.hero;
    if (h.light < 40 || h.hp >= h.maxHp) return;
    h.light -= 40;
    h.hp = Math.min(h.maxHp, h.hp + 38);
    s.rings.push({ x: h.x, y: h.y, r: 10, maxR: 76, col: '#8FBC84', life: 0.45 });
    s.floaters.push({ x: h.x, y: h.y - 32, txt: '+38', col: '#A8E6A3', life: 0.85 });
    playSfx('echo', soundRef.current);
  }, [mode]);

  // Keyboard bindings (Arrows = Move, WASD = Actions!)
  useEffect(() => {
    if (mode !== 'play') return;
    const kd = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'ArrowLeft') keysRef.current.left = true;
      else if (e.code === 'ArrowRight') keysRef.current.right = true;
      else if (e.code === 'ArrowUp' || e.code === 'Space') doJump();
      else if (e.code === 'ArrowDown' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') doLanternDash();
      else if (e.code === 'KeyA') doSlash();
      else if (e.code === 'KeyW') doLanternDash();
      else if (e.code === 'KeyS') doSunPulse();
      else if (e.code === 'KeyD' || e.code === 'KeyH') doHeal();
    };
    const ku = (e) => {
      if (e.code === 'ArrowLeft') keysRef.current.left = false;
      else if (e.code === 'ArrowRight') keysRef.current.right = false;
    };
    window.addEventListener('keydown', kd, { passive: false });
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [mode, doJump, doSlash, doLanternDash, doSunPulse, doHeal]);

  // 60fps Engine Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let hudT = 0;

    const update = (dt) => {
      const s = stateRef.current; if (!s) return;
      s.time += dt;
      if (s.hitstop > 0) { s.hitstop -= dt; return; }
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 28);

      const ch = s.ch;
      const h = s.hero;

      // Ambient clouds & petals always animate (even on Home title canvas!)
      for (const c of s.clouds) {
        c.x += c.spd * dt;
        if (c.x > W + 220) c.x = -c.w - 60;
      }
      for (const pt of s.petals) {
        pt.x += (pt.vx + Math.sin(s.time * 1.4 + pt.p) * 16) * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vr * dt;
        if (pt.x < -20) pt.x = W + 20;
        if (pt.y > H + 20) { pt.y = -20; pt.x = Math.random() * W; }
      }

      // Verlet scarf wind simulation (works on Home too!)
      const anchorX = h.x - h.dir * 6;
      const anchorY = h.y - 10;
      const sc = h.scarf;
      sc[0].x = anchorX; sc[0].y = anchorY;
      for (let i = 1; i < sc.length; i++) {
        const p = sc[i];
        const vx = (p.x - p.ox) * 0.86;
        const vy = (p.y - p.oy) * 0.86;
        p.ox = p.x; p.oy = p.y;
        const wind = -h.dir * (mode === 'home' ? 1.8 : 0.7) + Math.sin(s.time * 5 + i * 0.7) * 0.7;
        p.x += vx + wind;
        p.y += vy + 0.12 + Math.cos(s.time * 4 + i) * 0.35;
      }
      for (let k = 0; k < 3; k++) {
        for (let i = 1; i < sc.length; i++) {
          const prev = sc[i - 1], cur = sc[i];
          const dx = cur.x - prev.x, dy = cur.y - prev.y;
          const d = Math.hypot(dx, dy) || 1;
          const diff = (d - 6.5) / d;
          cur.x -= dx * diff; cur.y -= dy * diff;
        }
      }

      // Swaying grass reacts to wind + hero passing through!
      for (const g of s.grassBlades) {
        const target = Math.sin(s.time * 2.2 + g.p + g.x * 0.02) * 5;
        let push = 0;
        if (Math.abs(h.x - g.x) < 26 && Math.abs(h.y + h.h / 2 - g.y) < 34) {
          push = (g.x >= h.x ? 1 : -1) * 14;
        }
        g.lean += (target + push - g.lean) * Math.min(1, dt * 10);
      }

      if (mode === 'home') return;

      // Moving platforms
      for (const pl of ch.platforms) {
        if (pl.moving) {
          const px = pl.x;
          pl.x = pl.baseX + Math.sin(s.time * pl.moving.speed) * pl.moving.dx;
          pl.dx = pl.x - px;
        }
      }

      // Hero timers & squash-stretch recovery
      h.light = Math.min(h.maxLight, h.light + 6.5 * dt);
      h.sx += (1 - h.sx) * Math.min(1, dt * 12);
      h.sy += (1 - h.sy) * Math.min(1, dt * 12);
      if (h.invuln > 0) h.invuln = Math.max(0, h.invuln - dt);
      if (h.atkTimer > 0) h.atkTimer = Math.max(0, h.atkTimer - dt);
      if (h.atkCd > 0) h.atkCd = Math.max(0, h.atkCd - dt);
      if (h.comboReset > 0) h.comboReset = Math.max(0, h.comboReset - dt);
      if (h.dashCd > 0) h.dashCd = Math.max(0, h.dashCd - dt);
      if (h.coyote > 0) h.coyote = Math.max(0, h.coyote - dt);
      if (h.grappleLine) { h.grappleLine.life -= dt; if (h.grappleLine.life <= 0) h.grappleLine = null; }

      // Movement
      if (h.dashTimer > 0) {
        h.dashTimer -= dt;
      } else {
        const mv = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
        if (mv !== 0) { h.dir = mv; h.vx += (mv * 285 - h.vx) * Math.min(1, dt * 13); h.anim += dt * 10; }
        else h.vx *= Math.pow(0.002, dt);
      }

      h.vy = Math.min(720, h.vy + (h.wallSlide !== 0 && h.vy > 0 ? GRAV * 0.25 : GRAV) * dt);
      const prevB = h.y + h.h / 2;
      h.x = Math.max(20, Math.min(ch.width - 20, h.x + h.vx * dt));
      h.y += h.vy * dt;

      // Collisions
      const wasGround = h.onGround;
      h.onGround = false;
      h.wallSlide = 0;
      for (const pl of ch.platforms) {
        // Horizontal wall-slide check on tall stone pillars
        if (pl.wall && h.y + h.h / 2 > pl.y + 8 && h.y - h.h / 2 < pl.y + pl.h) {
          if (Math.abs((h.x + h.w / 2) - pl.x) < 10 && keysRef.current.right) {
            h.x = pl.x - h.w / 2; h.vx = 0; h.wallSlide = 1;
          } else if (Math.abs((h.x - h.w / 2) - (pl.x + pl.w)) < 10 && keysRef.current.left) {
            h.x = pl.x + pl.w + h.w / 2; h.vx = 0; h.wallSlide = -1;
          }
        }
        // Top landing
        if (h.x + h.w / 2 > pl.x && h.x - h.w / 2 < pl.x + pl.w) {
          if (h.vy >= 0 && prevB <= pl.y + 16 && h.y + h.h / 2 >= pl.y) {
            if (!wasGround && h.vy > 220) { h.sx = 1.24; h.sy = 0.78; }
            h.y = pl.y - h.h / 2; h.vy = 0; h.onGround = true; h.coyote = 0.13; h.jumps = 2;
            if (pl.dx) h.x += pl.dx;
          }
        }
      }

      // Gentle pit rescue
      if (h.y > H + 100) {
        h.x = Math.max(120, h.x - 160); h.y = 260; h.vy = 0;
        h.hp = Math.max(15, h.hp - 12);
        playSfx('hurt', soundRef.current);
      }

      // Hidden secret walls fade translucent when approached!
      for (const sec of ch.secrets) {
        const near = Math.hypot(sec.x + sec.w / 2 - h.x, sec.y + sec.h / 2 - h.y) < 95;
        if (near) sec.discovered = true;
        const targetA = sec.discovered ? 0.14 : 1;
        sec.alpha += (targetA - sec.alpha) * Math.min(1, dt * 6);
      }

      // NPC proximity dialogue
      s.npcText = null;
      for (const n of ch.npcs) {
        if (Math.hypot(n.x - h.x, n.y - 24 - h.y) < 120) {
          const line = n.lines[Math.floor(s.time / 4.2) % n.lines.length];
          s.npcText = { x: n.x, y: n.y - 102, name: n.name, line };
        }
      }

      // Echoes & Relics (pure discovery joy!)
      for (const e of ch.echoes) {
        if (!e.taken && Math.hypot(e.x - h.x, e.y - h.y) < 38) {
          e.taken = true;
          const sv = loadSave();
          if (!sv.echoesFound.includes(e.id)) writeSave({ ...sv, echoesFound: [...sv.echoesFound, e.id] });
          s.rings.push({ x: e.x, y: e.y, r: 10, maxR: 110, col: '#FFF5D6', life: 0.65 });
          playSfx('echo', soundRef.current);
          showBanner('Memory Echo Found', e.text, 4400);
          onEcho?.(e);
        }
      }
      for (const r of ch.relics) {
        if (!r.taken && Math.hypot(r.x - h.x, r.y - h.y) < 38) {
          r.taken = true;
          const sv = loadSave();
          if (!sv.relicsFound.includes(r.id)) writeSave({ ...sv, relicsFound: [...sv.relicsFound, r.id] });
          s.rings.push({ x: r.x, y: r.y, r: 10, maxR: 120, col: '#E8A838', life: 0.7 });
          playSfx('chapter', soundRef.current);
          showBanner(`Sun Relic Discovered: ${r.name}`, 'Recorded inside your Traveler’s Field Journal.', 4000);
        }
      }

      // Hanging Bells swing physics
      for (const b of ch.bells) {
        b.swingV += (-b.swing * 28 - b.swingV * 2.2) * dt;
        b.swing += b.swingV * dt;
      }

      // Active lantern glow decay
      for (const l of ch.lanterns) l.glow = Math.max(0, l.glow - dt * 1.8);

      // Staff slash hitbox (enemies, bells, pots, boss)
      if (h.atkTimer > 0) {
        const reach = 74;
        const sx = h.dir > 0 ? h.x : h.x - reach;
        for (const p of ch.pots) {
          if (p.alive && p.x > sx && p.x < sx + reach && Math.abs(p.y - h.y) < 46) {
            p.alive = false; h.light = Math.min(h.maxLight, h.light + 15);
            playSfx('hit', soundRef.current);
            for (let i = 0; i < 8; i++) s.sparks.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 160, vy: -80 - Math.random() * 90, life: 0.4, r: 3.5, col: '#C85A3A' });
          }
        }
        for (const b of ch.bells) {
          if (b.x > sx - 18 && b.x < sx + reach + 18 && Math.abs(b.y - h.y) < 64 && Math.abs(b.swingV) < 2) {
            b.swingV = h.dir * 6.5;
            if (!b.rung) {
              b.rung = true;
              const sv = loadSave();
              if (!sv.bellsRung.includes(b.id)) writeSave({ ...sv, bellsRung: [...sv.bellsRung, b.id] });
            }
            h.hp = Math.min(h.maxHp, h.hp + 25);
            h.light = h.maxLight;
            s.rings.push({ x: b.x, y: b.y, r: 12, maxR: 150, col: '#F5CB76', life: 0.6 });
            s.floaters.push({ x: b.x, y: b.y - 38, txt: 'RESONANCE', col: '#FFF5D6', life: 1.0 });
            playSfx('bell', soundRef.current);
          }
        }
        for (const e of ch.enemies) {
          if (e.hp > 0 && !h.hitSet.has(e) && e.x > sx - 20 && e.x < sx + reach + 20 && Math.abs(e.y - h.y) < 58) {
            h.hitSet.add(e); e.hp -= 20 + (h.combo === 3 ? 12 : 0); e.flash = 0.14; e.stun = 0.2;
            s.hitstop = 0.032; s.shake = 5;
            s.floaters.push({ x: e.x, y: e.y - 26, txt: `${20 + (h.combo === 3 ? 12 : 0)}`, col: '#FFF5D6', life: 0.6 });
            playSfx('hit', soundRef.current);
            if (e.hp <= 0) {
              const sv = loadSave(); writeSave({ ...sv, spiritsCleared: (sv.spiritsCleared || 0) + 1 });
              for (let i = 0; i < 14; i++) s.sparks.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 200, vy: -80 - Math.random() * 110, life: 0.5, r: 4, col: '#FFE8A3' });
            }
          }
        }
        if (ch.boss && ch.boss.hp > 0 && !h.hitSet.has(ch.boss)) {
          const b = ch.boss;
          if (Math.abs(b.x - (sx + reach / 2)) < 70 && Math.abs(b.y - h.y) < 88) {
            h.hitSet.add(b); b.hp -= 22 + (h.combo === 3 ? 12 : 0); b.flash = 0.14;
            s.hitstop = 0.04; s.shake = 7;
            s.floaters.push({ x: b.x, y: b.y - 54, txt: `${22 + (h.combo === 3 ? 12 : 0)}`, col: '#FFF5D6', life: 0.65 });
            playSfx('hit', soundRef.current);
          }
        }
      }

      // Enemies with telegraphed anticipation glow!
      for (const e of ch.enemies) {
        if (e.hp <= 0) continue;
        if (e.flash > 0) e.flash -= dt;
        if (e.stun > 0) { e.stun -= dt; continue; }
        e.x += e.vx * dt;
        if (e.x < e.minX) e.vx = Math.abs(e.vx);
        if (e.x > e.maxX) e.vx = -Math.abs(e.vx);
        if (e.kind === 'wisp' || e.kind === 'keeper') {
          e.atkCd -= dt;
          if (e.atkCd < 0.55 && e.atkCd > 0) e.telegraph = 1;
          else e.telegraph = 0;
          if (e.atkCd <= 0 && Math.abs(h.x - e.x) < 420) {
            e.atkCd = 3.1;
            const ang = Math.atan2(h.y - e.y, h.x - e.x);
            s.orbs.push({ x: e.x, y: e.y - 6, vx: Math.cos(ang) * 230, vy: Math.sin(ang) * 230, friendly: false, life: 3 });
          }
        }
        if (h.invuln <= 0 && Math.hypot(h.x - e.x, h.y - e.y) < 30) {
          h.hp = Math.max(0, h.hp - 12); h.invuln = 1.25; h.vy = -240; h.vx = (h.x >= e.x ? 1 : -1) * 200;
          s.shake = 8; playSfx('hurt', soundRef.current);
        }
      }
      ch.enemies = ch.enemies.filter((e) => e.hp > 0);

      // Final Boss: Eclipse Bell-Warden
      if (ch.boss && ch.boss.hp > 0) {
        const b = ch.boss;
        if (b.flash > 0) b.flash -= dt;
        b.x = Math.max(b.minX, Math.min(b.maxX, b.x + (h.x > b.x ? 1 : -1) * 58 * dt));
        b.vy += GRAV * dt; b.y += b.vy * dt;
        if (b.y + 48 >= b.groundY) {
          if (b.vy > 300) {
            s.rings.push({ x: b.x, y: b.groundY - 4, r: 16, maxR: 160, col: '#F5CB76', life: 0.45 });
            s.shake = 10; playSfx('bell', soundRef.current);
            if (h.onGround && Math.abs(h.x - b.x) < 150 && h.invuln <= 0) {
              h.hp = Math.max(0, h.hp - 16); h.invuln = 1.3;
            }
          }
          b.y = b.groundY - 48; b.vy = 0;
        }
        b.jumpCd -= dt;
        if (b.jumpCd <= 0 && Math.abs(h.x - b.x) < 520) { b.jumpCd = 5.0; b.vy = -560; }
        b.atkCd -= dt;
        b.telegraph = b.atkCd < 0.65 ? 1 : 0;
        if (b.atkCd <= 0 && Math.abs(h.x - b.x) < 620) {
          b.atkCd = 2.6;
          for (const d of [-0.22, 0, 0.22]) {
            const ang = Math.atan2(h.y - b.y, h.x - b.x) + d;
            s.orbs.push({ x: b.x, y: b.y - 12, vx: Math.cos(ang) * 245, vy: Math.sin(ang) * 245, friendly: false, life: 3.5 });
          }
        }
      } else if (ch.boss && ch.boss.hp <= 0 && !s.wardenDone) {
        s.wardenDone = true;
        const sv = loadSave(); writeSave({ ...sv, wardenDefeated: true });
        s.rings.push({ x: ch.boss.x, y: ch.boss.y, r: 20, maxR: 320, col: '#FFF5D6', life: 0.9 });
        playSfx('chapter', soundRef.current);
        showBanner('The Cloud Crown Awakens', 'Step through the Sun Gate to complete your pilgrimage.', 5000);
      }

      // Orbs (parryable!)
      for (const o of s.orbs) {
        o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt;
        if (!o.friendly && h.invuln <= 0 && Math.hypot(o.x - h.x, o.y - h.y) < 22) {
          o.life = 0; h.hp = Math.max(0, h.hp - 12); h.invuln = 1.15; s.shake = 7; playSfx('hurt', soundRef.current);
        } else if (o.friendly) {
          for (const e of ch.enemies) {
            if (e.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 30) { e.hp -= 44; o.life = 0; playSfx('hit', soundRef.current); }
          }
          if (ch.boss && ch.boss.hp > 0 && Math.hypot(o.x - ch.boss.x, o.y - ch.boss.y) < 55) { ch.boss.hp -= 48; ch.boss.flash = 0.2; o.life = 0; playSfx('hit', soundRef.current); }
        }
      }
      s.orbs = s.orbs.filter((o) => o.life > 0);

      // Respawn gently at start of chapter if fallen (zero harsh punishment!)
      if (h.hp <= 0) {
        h.x = 150; h.y = 400; h.hp = h.maxHp; h.light = h.maxLight; h.invuln = 1.2;
        showBanner('Lantern Rekindled', 'The warm wind carries you back to the terrace.', 2600);
      }

      // Sun Gate check (Chapter clear!)
      if (!s.ended && (!ch.boss || ch.boss.hp <= 0) && Math.hypot(h.x - ch.gateX, h.y - (ch.gateY - 40)) < 56) {
        s.ended = true;
        playSfx('chapter', soundRef.current);
        const sv = loadSave();
        const nextUn = Math.min(CHAPTERS.length, Math.max(sv.chapterUnlocked || 1, ch.id + 1));
        writeSave({ ...sv, chapterUnlocked: nextUn, lastChapter: Math.min(CHAPTERS.length, ch.id + 1) });
        if (ch.id >= CHAPTERS.length) {
          setVictory(true);
        } else {
          onChapterClear?.(ch.id + 1);
        }
      }

      // Camera smooth follow + gentle vista zoom!
      const targetCam = Math.max(0, Math.min(ch.width - W, h.x - W * 0.36 + h.dir * 52));
      s.camX += (targetCam - s.camX) * Math.min(1, dt * 5.2);
      const targetZ = ch.boss && ch.boss.hp > 0 && Math.abs(h.x - ch.boss.x) < 500 ? 0.94 : 1;
      s.zoom += (targetZ - s.zoom) * Math.min(1, dt * 2.5);

      s.sparks.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 280 * dt; p.life -= dt; });
      s.sparks = s.sparks.filter((p) => p.life > 0);
      s.rings.forEach((r) => { r.r += (r.maxR - r.r) * Math.min(1, dt * 7.5); r.life -= dt; });
      s.rings = s.rings.filter((r) => r.life > 0);
      s.floaters.forEach((f) => { f.y -= 32 * dt; f.life -= dt; });
      s.floaters = s.floaters.filter((f) => f.life > 0);

      hudT += dt;
      if (hudT > 0.12) {
        hudT = 0;
        const sv = loadSave();
        onHud?.({
          chapter: ch.id, title: ch.title, hp: Math.ceil(h.hp), maxHp: h.maxHp,
          light: Math.floor(h.light), echoes: sv.echoesFound.length, relics: sv.relicsFound.length,
          bossName: ch.boss && ch.boss.hp > 0 ? ch.boss.name : '',
          bossHp: Math.max(0, ch.boss?.hp || 0), bossMax: ch.boss?.maxHp || 0,
        });
      }
    };

    const draw = () => {
      const s = stateRef.current; if (!s) return;
      const ch = s.ch; const h = s.hero;
      ctx.save();
      if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);

      // Watercolor Sky Gradient
      const sg = ctx.createLinearGradient(0, 0, 0, H);
      sg.addColorStop(0, ch.skyTop); sg.addColorStop(0.56, ch.skyMid); sg.addColorStop(1, ch.skyBot);
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);

      // Warm Glowing Sun + Halo
      const sx = W * ch.sunX - s.camX * 0.03;
      const sy = H * ch.sunY;
      const sr = ctx.createRadialGradient(sx, sy, 12, sx, sy, 160);
      sr.addColorStop(0, ch.sunColor); sr.addColorStop(0.35, 'rgba(255,243,205,0.45)'); sr.addColorStop(1, 'rgba(255,243,205,0)');
      ctx.fillStyle = sr; ctx.beginPath(); ctx.arc(sx, sy, 160, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ch.sunColor; ctx.beginPath(); ctx.arc(sx, sy, 36, 0, Math.PI * 2); ctx.fill();

      // Slanted diagonal sunbeams
      ctx.save();
      ctx.fillStyle = 'rgba(255, 248, 224, 0.09)';
      for (let i = 0; i < 4; i++) {
        const bx = ((i * 340 - s.camX * 0.08 + s.time * 6) % (W + 400)) - 120;
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 110, 0); ctx.lineTo(bx - 160, H); ctx.lineTo(bx - 250, H); ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      // Soft painted clouds
      ctx.fillStyle = 'rgba(255, 250, 238, 0.55)';
      for (const c of s.clouds) {
        ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, c.h / 2); ctx.fill();
        ctx.beginPath(); ctx.arc(c.x + c.w * 0.35, c.y, c.h * 0.65, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(c.x + c.w * 0.65, c.y - 4, c.h * 0.55, 0, Math.PI * 2); ctx.fill();
      }

      // Layered Watercolor Hills (parallax!)
      const drawHills = (col, mult, baseY, amp, freq) => {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 28) {
          const y = baseY - Math.abs(Math.sin((x + s.camX * mult) * freq)) * amp;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      };
      drawHills(ch.farHill, 0.08, 430, 110, 0.0028);
      drawHills(ch.midHill, 0.16, 470, 82, 0.0041);
      drawHills(ch.nearHill, 0.28, 520, 56, 0.0055);

      // Soft atmospheric ground fog
      const fg = ctx.createLinearGradient(0, 340, 0, H);
      fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(1, ch.fog);
      ctx.fillStyle = fg; ctx.fillRect(0, 340, W, H - 340);

      // World space camera transform
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(s.zoom, s.zoom);
      ctx.translate(-W / 2 - s.camX, -H / 2);

      // Stone Platforms & Pillars
      for (const pl of ch.platforms) {
        ctx.fillStyle = ch.stoneDark;
        ctx.beginPath(); ctx.roundRect(pl.x + 5, pl.y + 6, pl.w, pl.h, 8); ctx.fill();
        ctx.fillStyle = ch.stone;
        ctx.beginPath(); ctx.roundRect(pl.x, pl.y, pl.w, pl.h, 8); ctx.fill();
        // Carved highlight top
        ctx.fillStyle = 'rgba(255, 245, 220, 0.22)';
        ctx.fillRect(pl.x + 8, pl.y + 10, pl.w - 16, 6);
        if (pl.grass) {
          ctx.fillStyle = ch.grass;
          ctx.beginPath(); ctx.roundRect(pl.x - 2, pl.y - 2, pl.w + 4, 15, 7); ctx.fill();
          ctx.fillStyle = ch.grassLight;
          ctx.fillRect(pl.x + 4, pl.y - 1, pl.w - 8, 5);
        }
      }

      // Wind-reactive swaying painted grass blades!
      ctx.strokeStyle = ch.grassLight;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const g of s.grassBlades) {
        ctx.beginPath();
        ctx.moveTo(g.x + (g.pl.moving ? g.pl.x - g.pl.baseX : 0), g.y);
        ctx.quadraticCurveTo(g.x + g.lean * 0.5 + (g.pl.moving ? g.pl.x - g.pl.baseX : 0), g.y - g.h * 0.5, g.x + g.lean + (g.pl.moving ? g.pl.x - g.pl.baseX : 0), g.y - g.h);
        ctx.stroke();
      }

      // Floating Sky Lantern Anchors (signature grapple!)
      for (const l of ch.lanterns) {
        const dist = Math.hypot(l.x - h.x, l.y - h.y);
        const near = mode === 'play' && dist < 320;
        const bob = Math.sin(s.time * 2.4 + l.x * 0.03) * 4;
        ctx.save();
        ctx.translate(l.x, l.y + bob);
        // Subtle tether ring when in grapple range
        if (near) {
          ctx.strokeStyle = 'rgba(255, 240, 180, 0.72)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, 26 + Math.sin(s.time * 6) * 3, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.shadowColor = '#F5B841'; ctx.shadowBlur = 18 + l.glow * 18;
        ctx.fillStyle = '#FFE8A3';
        ctx.beginPath(); ctx.roundRect(-10, -13, 20, 26, 7); ctx.fill();
        ctx.fillStyle = '#C85A3A';
        ctx.fillRect(-11, -15, 22, 4); ctx.fillRect(-9, 11, 18, 4);
        ctx.restore();
      }

      // Hanging Brass Bells
      for (const b of ch.bells) {
        ctx.save();
        ctx.translate(b.x, b.y - 38);
        ctx.rotate(b.swing);
        ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 16); ctx.stroke();
        ctx.shadowColor = b.rung ? '#F5CB76' : 'transparent'; ctx.shadowBlur = b.rung ? 16 : 0;
        ctx.fillStyle = b.rung ? '#F5CB76' : '#A67C52';
        ctx.beginPath(); ctx.moveTo(-14, 34); ctx.quadraticCurveTo(-12, 14, 0, 14); ctx.quadraticCurveTo(12, 14, 14, 34); ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // Hidden Alcove Fake Walls (fade open mysteriously!)
      for (const sec of ch.secrets) {
        ctx.save();
        ctx.globalAlpha = sec.alpha;
        ctx.fillStyle = ch.stone;
        ctx.fillRect(sec.x, sec.y, sec.w, sec.h);
        // Subtle crack hint lines so curious players notice them!
        ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(sec.x + 18, sec.y + 12); ctx.lineTo(sec.x + 34, sec.y + 42); ctx.lineTo(sec.x + 22, sec.y + 78); ctx.stroke();
        ctx.restore();
      }

      // Memory Echoes (floating luminous pearls)
      for (const e of ch.echoes) {
        if (e.taken) continue;
        const ey = e.y + Math.sin(s.time * 3 + e.x) * 6;
        ctx.save();
        ctx.shadowColor = '#FFF5D6'; ctx.shadowBlur = 20;
        ctx.fillStyle = '#FFF9E8';
        ctx.beginPath(); ctx.arc(e.x, ey, 9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(232,168,56,0.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(e.x, ey, 15 + Math.sin(s.time * 4) * 2, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // Sun Relics
      for (const r of ch.relics) {
        if (r.taken) continue;
        const ry = r.y + Math.sin(s.time * 2.8 + r.x) * 5;
        ctx.save();
        ctx.translate(r.x, ry); ctx.rotate(s.time * 1.2);
        ctx.shadowColor = '#E8A838'; ctx.shadowBlur = 18;
        ctx.fillStyle = '#F5CB76';
        ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(10, 0); ctx.lineTo(0, 12); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // Pots
      for (const p of ch.pots) {
        if (!p.alive) continue;
        ctx.fillStyle = '#C85A3A';
        ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 11, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7A3420'; ctx.fillRect(p.x - 7, p.y - 9, 14, 5);
      }

      // Quiet NPC Companions
      for (const n of ch.npcs) {
        ctx.fillStyle = n.color;
        ctx.beginPath(); ctx.moveTo(n.x - 14, n.y); ctx.lineTo(n.x - 6, n.y - 34); ctx.lineTo(n.x + 6, n.y - 34); ctx.lineTo(n.x + 14, n.y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#2A211B';
        ctx.beginPath(); ctx.arc(n.x, n.y - 40, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFE8A3';
        ctx.beginPath(); ctx.arc(n.x + 14, n.y - 24, 5, 0, Math.PI * 2); ctx.fill();
      }

      // Sun Gate Exit Arch
      ctx.save();
      ctx.translate(ch.gateX, ch.gateY);
      const gateOpen = !ch.boss || ch.boss.hp <= 0;
      ctx.strokeStyle = gateOpen ? ch.accent : '#6B6560'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(0, -40, 42, Math.PI, 0); ctx.lineTo(42, 0); ctx.moveTo(-42, -40); ctx.lineTo(-42, 0); ctx.stroke();
      if (gateOpen) {
        ctx.fillStyle = ch.sunColor; ctx.globalAlpha = 0.28 + Math.sin(s.time * 4) * 0.1;
        ctx.beginPath(); ctx.arc(0, -40, 36, Math.PI, 0); ctx.lineTo(36, 0); ctx.lineTo(-36, 0); ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      // Enemies (Ink-Shadow Spirits with white parry anticipation flash!)
      for (const e of ch.enemies) {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.fillStyle = e.flash > 0 ? '#FFF9E8' : e.telegraph > 0 ? '#FFFFFF' : '#241F29';
        ctx.shadowColor = e.telegraph > 0 ? '#FFFFFF' : 'rgba(36,31,41,0.5)'; ctx.shadowBlur = e.telegraph > 0 ? 18 : 8;
        ctx.beginPath(); ctx.arc(0, 0, e.kind === 'keeper' ? 22 : 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = e.telegraph > 0 ? '#E8A838' : '#FFE8A3';
        ctx.beginPath(); ctx.arc(-5, -3, 3, 0, Math.PI * 2); ctx.arc(5, -3, 3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Final Boss: Eclipse Bell-Warden
      if (ch.boss && ch.boss.hp > 0) {
        const b = ch.boss;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.shadowColor = b.telegraph > 0 ? '#FFF5D6' : '#E8A838'; ctx.shadowBlur = 24;
        ctx.fillStyle = b.flash > 0 ? '#FFF9E8' : '#241F29';
        ctx.beginPath(); ctx.moveTo(-42, 46); ctx.quadraticCurveTo(-38, -42, 0, -46); ctx.quadraticCurveTo(38, -42, 42, 46); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#F5CB76'; ctx.lineWidth = 3.5; ctx.stroke();
        ctx.fillStyle = b.telegraph > 0 ? '#FFFFFF' : '#F5CB76';
        ctx.beginPath(); ctx.arc(-14, -8, 6, 0, Math.PI * 2); ctx.arc(14, -8, 6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Grapple golden thread
      if (h.grappleLine) {
        ctx.save();
        ctx.strokeStyle = '#FFE8A3'; ctx.lineWidth = 3; ctx.globalAlpha = h.grappleLine.life * 3.5;
        ctx.beginPath(); ctx.moveTo(h.x, h.y - 6); ctx.lineTo(h.grappleLine.x, h.grappleLine.y); ctx.stroke();
        ctx.restore();
      }

      // Verlet Physics Flowing Scarf!
      ctx.save();
      ctx.strokeStyle = '#C85A3A';
      ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(h.scarf[0].x, h.scarf[0].y);
      for (let i = 1; i < h.scarf.length; i++) ctx.lineTo(h.scarf[i].x, h.scarf[i].y);
      ctx.stroke();
      ctx.restore();

      // Hero Traveler (with squash & stretch!)
      ctx.save();
      ctx.translate(h.x, h.y + h.h / 2);
      ctx.scale(h.sx, h.sy);
      ctx.translate(0, -h.h / 2);
      if (h.invuln > 0 && Math.floor(s.time * 16) % 2 === 0 && mode === 'play') ctx.globalAlpha = 0.6;
      // Cloak silhouette
      ctx.fillStyle = '#2A211B';
      ctx.beginPath(); ctx.moveTo(-13, 20); ctx.lineTo(-8, -10); ctx.lineTo(8, -10); ctx.lineTo(13, 20); ctx.closePath(); ctx.fill();
      // Cream traveler hat/hood
      ctx.fillStyle = '#FAF3E3';
      ctx.beginPath(); ctx.arc(0, -15, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C85A3A'; ctx.fillRect(-10, -21, 20, 4);
      // Sunlit Lantern Staff / sweeping arc!
      if (h.atkTimer <= 0) {
        ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(h.dir * 8, 12); ctx.lineTo(h.dir * 18, -18); ctx.stroke();
        ctx.fillStyle = '#FFE8A3';
        ctx.beginPath(); ctx.arc(h.dir * 18, -18, 4.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.shadowColor = '#FFE8A3'; ctx.shadowBlur = 18;
        ctx.strokeStyle = '#FFF5D6'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath();
        if (h.dir > 0) ctx.arc(4, 0, 56, -1.25, 0.9);
        else ctx.arc(-4, 0, 56, Math.PI - 0.9, Math.PI + 1.25);
        ctx.stroke();
      }
      ctx.restore();

      // Orbs, rings, sparks, floaters
      for (const o of s.orbs) {
        ctx.save();
        ctx.fillStyle = o.friendly ? '#FFE8A3' : '#241F29';
        ctx.strokeStyle = o.friendly ? '#FFF9E8' : '#E8A838'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(o.x, o.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      for (const r of s.rings) {
        ctx.globalAlpha = Math.max(0, r.life * 2);
        ctx.strokeStyle = r.col; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const sp of s.sparks) {
        ctx.globalAlpha = Math.max(0, sp.life * 2);
        ctx.fillStyle = sp.col; ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const f of s.floaters) {
        ctx.globalAlpha = Math.max(0, f.life);
        ctx.font = 'bold 14px Cormorant Garamond, serif'; ctx.textAlign = 'center';
        ctx.fillStyle = f.col; ctx.fillText(f.txt, f.x, f.y);
      }
      ctx.globalAlpha = 1;

      // Floating NPC poetic dialogue bubble
      if (s.npcText) {
        const n = s.npcText;
        ctx.save();
        ctx.fillStyle = 'rgba(250, 243, 227, 0.94)';
        ctx.strokeStyle = 'rgba(91, 70, 54, 0.35)'; ctx.lineWidth = 1.5;
        const tw = Math.min(320, Math.max(200, n.line.length * 6.2));
        ctx.beginPath(); ctx.roundRect(n.x - tw / 2, n.y - 42, tw, 46, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#C85A3A'; ctx.font = 'bold 10px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(n.name.toUpperCase(), n.x, n.y - 26);
        ctx.fillStyle = '#2A211B'; ctx.font = 'italic 13px Cormorant Garamond, serif';
        ctx.fillText(n.line, n.x, n.y - 8);
        ctx.restore();
      }

      ctx.restore(); // end world camera

      // Foreground drifting watercolor petals
      ctx.fillStyle = ch.petal;
      for (const pt of s.petals) {
        ctx.save();
        ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot);
        ctx.globalAlpha = 0.78;
        ctx.beginPath(); ctx.ellipse(0, 0, pt.r * 1.4, pt.r * 0.65, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    };

    const tick = (now) => {
      if (!lastRef.current) lastRef.current = now;
      const dt = Math.min(0.033, (now - lastRef.current) / 1000);
      lastRef.current = now;
      update(dt);
      draw();
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [mode, showBanner, onChapterClear, onEcho, onHud]);

  return (
    <div
      className="relative w-full h-full flex items-center justify-center bg-[#2A211B] select-none touch-none overflow-hidden"
      onMouseDown={() => { if (mode === 'play') doSlash(); }}
    >
      <canvas ref={canvasRef} width={W} height={H} className="w-full h-full object-cover block" />

      {/* Poetic Discovery Banner */}
      {banner && mode === 'play' && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 max-w-md w-[90%] text-center solis-paper rounded-2xl px-5 py-3 animate-fade-in">
          <div className="solis-serif text-lg sm:text-xl font-bold text-ink">{banner.title}</div>
          {banner.sub && <div className="solis-serif italic text-xs sm:text-sm text-umber mt-0.5">{banner.sub}</div>}
        </div>
      )}

      {/* Ending Dawn Screen */}
      {victory && (
        <div className="absolute inset-0 bg-[#2A211B]/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="solis-paper max-w-md w-full rounded-3xl p-8 text-center space-y-4">
            <div className="text-xs uppercase tracking-[0.26em] text-terracotta font-semibold">Pilgrimage Complete</div>
            <h2 className="solis-serif text-4xl font-bold text-ink">The Sun Rises Again</h2>
            <p className="solis-serif italic text-base text-umber">
              The Great Bell of the Cloud Crown rings across every terrace. Thank you for walking the sunlit sky.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button type="button" onClick={() => initWorld(1)} className="solis-pill">Walk Again</button>
              <button type="button" onClick={onExit} className="solis-glass">Return Home</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
