import React, { useEffect, useRef, useState, useCallback } from 'react';
import { CHAPTERS } from '../lib/worldData';
import { loadSave, writeSave, xpNeeded } from '../lib/storage';
import { playSfx, startAmbientChimes, stopAmbientChimes } from '../lib/sound';

const W = 1120;
const H = 600;
const GRAV = 1520;

function makeScarf(x, y) {
  return Array.from({ length: 8 }, (_, i) => ({ x: x - i * 6, y: y - 8, ox: x - i * 6, oy: y - 8 }));
}

function cloneChapter(id) {
  const src = CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
  return {
    ...src,
    platforms: src.platforms.map((p) => ({ ...p, baseX: p.x, dx: 0, shakeT: 0, goneT: 0, active: true })),
    spikes: (src.spikes || []).map((s) => ({ ...s })),
    pendulums: (src.pendulums || []).map((p) => ({ ...p })),
    boulders: (src.boulders || []).map((b) => ({ ...b })),
    secrets: src.secrets.map((s) => ({ ...s, alpha: 1, discovered: false })),
    lanterns: src.lanterns.map((l) => ({ ...l, glow: 0 })),
    bells: src.bells.map((b) => ({ ...b, rung: false, swing: 0, swingV: 0 })),
    echoes: src.echoes.map((e) => ({ ...e, taken: false })),
    relics: src.relics.map((r) => ({ ...r, taken: false })),
    coins: (src.coins || []).map((c) => ({ ...c, taken: false })),
    npcs: src.npcs.map((n) => ({ ...n })),
    enemies: src.enemies.map((e) => ({ ...e, vx: -58 - id * 10, flash: 0, telegraph: 0, atkCd: 1.9, stun: 0 })),
    boss: src.boss ? { ...src.boss, vx: -68, vy: 0, flash: 0, telegraph: 0, atkCd: 2.3, jumpCd: 4.0 } : null,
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
  const [banner, setBanner] = useState(null);
  const [victory, setVictory] = useState(false);
  const [fallen, setFallen] = useState(false);

  const showBanner = useCallback((title, sub = '', ms = 3200) => {
    setBanner({ title, sub });
    setTimeout(() => setBanner((cur) => (cur?.title === title ? null : cur)), ms);
  }, []);

  const grantXp = useCallback((s, amt) => {
    const sv = loadSave();
    let lvl = sv.heroLevel || 1;
    let xp = (sv.heroXp || 0) + amt;
    let up = false;
    while (xp >= xpNeeded(lvl)) { xp -= xpNeeded(lvl); lvl += 1; up = true; }
    writeSave({ ...sv, heroLevel: lvl, heroXp: xp });
    if (up && s) {
      s.hero.maxHp += 15; s.hero.hp = s.hero.maxHp; s.hero.atk += 5;
      s.floaters.push({ x: s.hero.x, y: s.hero.y - 48, txt: `LEVEL UP! LV ${lvl}`, col: '#FFF5D6', life: 1.5 });
      playSfx('chapter', soundRef.current);
    }
  }, []);

  const initWorld = useCallback((chId) => {
    const ch = cloneChapter(chId);
    const save = loadSave();
    const lvl = save.heroLevel || 1;
    for (const e of ch.echoes) if (save.echoesFound.includes(e.id)) e.taken = true;
    for (const r of ch.relics) if (save.relicsFound.includes(r.id)) r.taken = true;

    const grassBlades = [];
    for (const pl of ch.platforms) {
      if (!pl.grass) continue;
      for (let gx = pl.x + 8; gx < pl.x + pl.w - 8; gx += 11) {
        grassBlades.push({ x: gx, y: pl.y, h: 9 + Math.random() * 11, lean: 0, p: Math.random() * Math.PI * 2, pl });
      }
    }

    const maxHp = 100 + (lvl - 1) * 15;
    stateRef.current = {
      time: 0, ch,
      hero: {
        x: 150, y: (ch.platforms[0]?.y || 470) - 24,
        vx: 0, vy: 0, w: 24, h: 42, dir: 1, sx: 1, sy: 1,
        onGround: false, coyote: 0, jumps: 2, wallSlide: 0,
        hp: maxHp, maxHp, light: 100, maxLight: 100, lives: 3, atk: 20 + (lvl - 1) * 5,
        invuln: 0.6, atkTimer: 0, atkCd: 0, combo: 0, comboReset: 0,
        dashTimer: 0, dashCd: 0, grappleLine: null, hitSet: new Set(),
        scarf: makeScarf(150, 446), anim: 0,
      },
      camX: 0, zoom: 1, shake: 0, hitstop: 0,
      sparks: [], orbs: [], rings: [], floaters: [],
      petals: Array.from({ length: 38 }, (_, i) => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: -28 - Math.random() * 34, vy: 18 + Math.random() * 24,
        r: 2.5 + Math.random() * 3, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 3, p: i,
      })),
      clouds: Array.from({ length: 7 }, (_, i) => ({
        x: (i * 220) % (W + 300) - 100, y: 55 + (i % 3) * 58,
        w: 150 + (i % 4) * 55, h: 36 + (i % 3) * 14, spd: 8 + (i % 3) * 5,
      })),
      grassBlades, ended: false, npcText: null, bossDone: false,
    };
    setVictory(false); setFallen(false);
    if (mode === 'play') showBanner(`Ch. ${ch.id} — ${ch.title}`, ch.mission, 3400);
  }, [mode, showBanner]);

  useEffect(() => { initWorld(chapterId); }, [chapterId, initWorld]);
  useEffect(() => {
    if (mode === 'play') startAmbientChimes(soundOn);
    return () => stopAmbientChimes();
  }, [mode, soundOn]);

  const doJump = useCallback(() => {
    const s = stateRef.current; if (!s || mode !== 'play' || s.fallen) return;
    const h = s.hero;
    if (h.onGround || h.coyote > 0) {
      h.vy = -515; h.onGround = false; h.coyote = 0; h.jumps = 1; h.sx = 0.82; h.sy = 1.18;
      playSfx('jump', soundRef.current);
    } else if (h.jumps > 0) {
      h.vy = -475; h.jumps = 0; h.sx = 0.84; h.sy = 1.16;
      for (let i = 0; i < 8; i++) s.sparks.push({ x: h.x + (Math.random() - 0.5) * 18, y: h.y + h.h / 2, vx: (Math.random() - 0.5) * 110, vy: 20 + Math.random() * 60, life: 0.35, r: 3.5, col: s.ch.sunColor });
      playSfx('jump', soundRef.current);
    }
  }, [mode]);

  const doSlash = useCallback(() => {
    const s = stateRef.current; if (!s || mode !== 'play' || s.fallen) return;
    const h = s.hero;
    if (h.atkCd > 0) return;
    h.combo = h.comboReset > 0 ? (h.combo % 3) + 1 : 1;
    h.comboReset = 0.7; h.atkTimer = 0.22; h.atkCd = 0.24; h.hitSet.clear();
    h.vx += h.dir * (h.combo === 3 ? 115 : 48);
    playSfx('slash', soundRef.current);
    for (const o of s.orbs) {
      if (!o.friendly && Math.hypot(o.x - h.x, o.y - h.y) < 82) {
        o.friendly = true; o.vx = -o.vx * 1.5; o.vy = -o.vy * 1.5;
        s.hitstop = 0.08; s.shake = 9; h.light = Math.min(h.maxLight, h.light + 35);
        s.rings.push({ x: o.x, y: o.y, r: 10, maxR: 85, col: '#FFF5D6', life: 0.35 });
        s.floaters.push({ x: o.x, y: o.y - 22, txt: 'PARRY!', col: '#FFF5D6', life: 0.9 });
        const sv = loadSave(); writeSave({ ...sv, parries: (sv.parries || 0) + 1 });
        grantXp(s, 18); playSfx('parry', soundRef.current);
      }
    }
  }, [mode, grantXp]);

  const doLanternDash = useCallback(() => {
    const s = stateRef.current; if (!s || mode !== 'play' || s.fallen) return;
    const h = s.hero;
    if (h.dashCd > 0) return;
    let bestL = null, bestD = 330;
    for (const l of s.ch.lanterns) {
      const d = Math.hypot(l.x - h.x, l.y - h.y);
      if (d < bestD && d > 36) { bestD = d; bestL = l; }
    }
    if (bestL) {
      const ang = Math.atan2(bestL.y - h.y, bestL.x - h.x);
      h.vx = Math.cos(ang) * 650; h.vy = Math.sin(ang) * 600 - 110; h.dir = bestL.x >= h.x ? 1 : -1;
      h.dashTimer = 0.24; h.dashCd = 0.7; h.invuln = Math.max(h.invuln, 0.38);
      h.grappleLine = { x: bestL.x, y: bestL.y, life: 0.28 }; bestL.glow = 1;
      s.rings.push({ x: bestL.x, y: bestL.y, r: 8, maxR: 60, col: '#FFE599', life: 0.35 });
      playSfx('lantern', soundRef.current);
    } else {
      h.dashTimer = 0.2; h.dashCd = 0.9; h.invuln = Math.max(h.invuln, 0.28);
      h.vx = h.dir * 580; h.vy = Math.min(0, h.vy * 0.2); h.sx = 1.28; h.sy = 0.78;
      playSfx('dash', soundRef.current);
    }
  }, [mode]);

  const doSunPulse = useCallback(() => {
    const s = stateRef.current; if (!s || mode !== 'play' || s.fallen) return;
    const h = s.hero;
    if (h.light < 30) return;
    h.light -= 30; s.rings.push({ x: h.x, y: h.y, r: 16, maxR: 225, col: '#FFE8A3', life: 0.5 }); s.shake = 8;
    playSfx('pulse', soundRef.current);
    for (const sec of s.ch.secrets) if (Math.hypot(sec.x + sec.w / 2 - h.x, sec.y + sec.h / 2 - h.y) < 260) sec.discovered = true;
    const dmg = Math.round(h.atk * 1.45);
    for (const e of s.ch.enemies) if (e.hp > 0 && Math.hypot(e.x - h.x, e.y - h.y) < 215) { e.hp -= dmg; e.stun = 0.9; e.flash = 0.16; s.floaters.push({ x: e.x, y: e.y - 26, txt: `${dmg}`, col: '#FFE8A3', life: 0.65 }); }
    if (s.ch.boss && s.ch.boss.hp > 0 && Math.hypot(s.ch.boss.x - h.x, s.ch.boss.y - h.y) < 225) { s.ch.boss.hp -= dmg; s.ch.boss.flash = 0.18; }
  }, [mode]);

  const doHeal = useCallback(() => {
    const s = stateRef.current; if (!s || mode !== 'play' || s.fallen) return;
    const h = s.hero;
    if (h.light < 40 || h.hp >= h.maxHp) return;
    h.light -= 40; h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.42));
    s.rings.push({ x: h.x, y: h.y, r: 10, maxR: 76, col: '#8FBC84', life: 0.45 });
    s.floaters.push({ x: h.x, y: h.y - 32, txt: `+HEAL`, col: '#A8E6A3', life: 0.85 });
    playSfx('echo', soundRef.current);
  }, [mode]);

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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let hudT = 0;

    const hurtHero = (s, dmg, fromX) => {
      const h = s.hero;
      if (h.invuln > 0 || s.fallen || s.ended) return;
      h.hp = Math.max(0, h.hp - dmg);
      h.invuln = 1.05; h.vy = -250; h.vx = (h.x >= fromX ? 1 : -1) * 210;
      s.shake = 9;
      s.floaters.push({ x: h.x, y: h.y - 28, txt: `-${dmg}`, col: '#FB7185', life: 0.7 });
      playSfx('hurt', soundRef.current);
      if (h.hp <= 0) {
        h.lives -= 1;
        if (h.lives <= 0) {
          s.fallen = true; setFallen(true);
        } else {
          h.hp = h.maxHp; h.light = h.maxLight; h.x = Math.max(150, h.x - 180); h.y = 320; h.vy = 0; h.invuln = 1.6;
          showBanner(`${h.lives} Lantern ${h.lives === 1 ? 'Life' : 'Lives'} Left`, 'Rise again, traveler.', 2200);
        }
      }
    };

    const update = (dt) => {
      const s = stateRef.current; if (!s) return;
      s.time += dt;
      if (s.hitstop > 0) { s.hitstop -= dt; return; }
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 28);
      const ch = s.ch, h = s.hero;

      for (const c of s.clouds) { c.x += c.spd * dt; if (c.x > W + 220) c.x = -c.w - 60; }
      for (const pt of s.petals) {
        pt.x += (pt.vx + Math.sin(s.time * 1.4 + pt.p) * 16) * dt; pt.y += pt.vy * dt; pt.rot += pt.vr * dt;
        if (pt.x < -20) pt.x = W + 20; if (pt.y > H + 20) { pt.y = -20; pt.x = Math.random() * W; }
      }

      const sc = h.scarf; sc[0].x = h.x - h.dir * 6; sc[0].y = h.y - 10;
      for (let i = 1; i < sc.length; i++) {
        const p = sc[i], vx = (p.x - p.ox) * 0.86, vy = (p.y - p.oy) * 0.86;
        p.ox = p.x; p.oy = p.y;
        p.x += vx - h.dir * (mode === 'home' ? 1.8 : 0.7) + Math.sin(s.time * 5 + i * 0.7) * 0.7;
        p.y += vy + 0.12 + Math.cos(s.time * 4 + i) * 0.35;
      }
      for (let k = 0; k < 3; k++) for (let i = 1; i < sc.length; i++) {
        const prev = sc[i - 1], cur = sc[i], dx = cur.x - prev.x, dy = cur.y - prev.y, d = Math.hypot(dx, dy) || 1, diff = (d - 6.5) / d;
        cur.x -= dx * diff; cur.y -= dy * diff;
      }
      for (const g of s.grassBlades) {
        const target = Math.sin(s.time * 2.2 + g.p + g.x * 0.02) * 5;
        const push = Math.abs(h.x - g.x) < 26 && Math.abs(h.y + h.h / 2 - g.y) < 34 ? (g.x >= h.x ? 1 : -1) * 14 : 0;
        g.lean += (target + push - g.lean) * Math.min(1, dt * 10);
      }

      if (mode === 'home' || s.fallen) return;

      // Platforms (moving + crumbling Mario blocks!)
      for (const pl of ch.platforms) {
        if (pl.moving) { const px = pl.x; pl.x = pl.baseX + Math.sin(s.time * pl.moving.speed) * pl.moving.dx; pl.dx = pl.x - px; }
        if (pl.crumble) {
          if (pl.shakeT > 0) {
            pl.shakeT -= dt;
            if (pl.shakeT <= 0) { pl.active = false; pl.goneT = 3.0; }
          } else if (!pl.active) {
            pl.goneT -= dt;
            if (pl.goneT <= 0) pl.active = true;
          }
        }
      }

      h.light = Math.min(h.maxLight, h.light + 6 * dt);
      h.sx += (1 - h.sx) * Math.min(1, dt * 12); h.sy += (1 - h.sy) * Math.min(1, dt * 12);
      if (h.invuln > 0) h.invuln = Math.max(0, h.invuln - dt);
      if (h.atkTimer > 0) h.atkTimer = Math.max(0, h.atkTimer - dt);
      if (h.atkCd > 0) h.atkCd = Math.max(0, h.atkCd - dt);
      if (h.comboReset > 0) h.comboReset = Math.max(0, h.comboReset - dt);
      if (h.dashCd > 0) h.dashCd = Math.max(0, h.dashCd - dt);
      if (h.coyote > 0) h.coyote = Math.max(0, h.coyote - dt);
      if (h.grappleLine) { h.grappleLine.life -= dt; if (h.grappleLine.life <= 0) h.grappleLine = null; }

      if (h.dashTimer > 0) h.dashTimer -= dt;
      else {
        const mv = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
        if (mv !== 0) { h.dir = mv; h.vx += (mv * 290 - h.vx) * Math.min(1, dt * 13); h.anim += dt * 10; }
        else h.vx *= Math.pow(0.002, dt);
      }

      h.vy = Math.min(760, h.vy + (h.wallSlide !== 0 && h.vy > 0 ? GRAV * 0.25 : GRAV) * dt);
      const prevB = h.y + h.h / 2;
      h.x = Math.max(20, Math.min(ch.width - 20, h.x + h.vx * dt));
      h.y += h.vy * dt;

      const wasG = h.onGround; h.onGround = false; h.wallSlide = 0;
      for (const pl of ch.platforms) {
        if (!pl.active) continue;
        if (pl.wall && h.y + h.h / 2 > pl.y + 8 && h.y - h.h / 2 < pl.y + pl.h) {
          if (Math.abs((h.x + h.w / 2) - pl.x) < 10 && keysRef.current.right) { h.x = pl.x - h.w / 2; h.vx = 0; h.wallSlide = 1; }
          else if (Math.abs((h.x - h.w / 2) - (pl.x + pl.w)) < 10 && keysRef.current.left) { h.x = pl.x + pl.w + h.w / 2; h.vx = 0; h.wallSlide = -1; }
        }
        if (h.x + h.w / 2 > pl.x && h.x - h.w / 2 < pl.x + pl.w && h.vy >= 0 && prevB <= pl.y + 16 && h.y + h.h / 2 >= pl.y) {
          if (!wasG && h.vy > 220) { h.sx = 1.24; h.sy = 0.78; }
          h.y = pl.y - h.h / 2; h.vy = 0; h.onGround = true; h.coyote = 0.13; h.jumps = 2;
          if (pl.dx) h.x += pl.dx;
          if (pl.crumble && pl.shakeT <= 0) pl.shakeT = 0.75;
        }
      }

      if (h.y > H + 100) hurtHero(s, 35, h.x);

      // THREATS: Spikes, Rolling Boulders, Swinging Pendulum Blades!
      for (const sk of ch.spikes) {
        if (h.x + 10 > sk.x && h.x - 10 < sk.x + sk.w && h.y + h.h / 2 > sk.y && h.y - h.h / 2 < sk.y + 18) hurtHero(s, 22, sk.x + sk.w / 2);
      }
      for (const bd of ch.boulders) {
        bd.x += bd.vx * dt;
        if (bd.x < bd.minX) bd.vx = Math.abs(bd.vx);
        if (bd.x > bd.maxX) bd.vx = -Math.abs(bd.vx);
        if (Math.hypot(h.x - bd.x, h.y - bd.y) < 30) hurtHero(s, 22, bd.x);
      }
      for (const pd of ch.pendulums) {
        const ang = Math.sin(s.time * pd.spd) * pd.amp;
        const bx = pd.x + Math.sin(ang) * pd.len;
        const by = pd.y + Math.cos(ang) * pd.len;
        pd.bx = bx; pd.by = by;
        if (Math.hypot(h.x - bx, h.y - by) < 30) hurtHero(s, 26, bx);
      }

      // Coins / Sun Shards (Mario-style reward arcs!)
      for (const cn of ch.coins) {
        if (!cn.taken && Math.hypot(cn.x - h.x, cn.y - h.y) < 28) {
          cn.taken = true; h.light = Math.min(h.maxLight, h.light + 8);
          const sv = loadSave(); writeSave({ ...sv, shards: (sv.shards || 0) + 10 });
          grantXp(s, 10); playSfx('echo', soundRef.current);
          s.floaters.push({ x: cn.x, y: cn.y - 14, txt: '+10', col: '#FFE8A3', life: 0.5 });
        }
      }

      for (const sec of ch.secrets) {
        if (Math.hypot(sec.x + sec.w / 2 - h.x, sec.y + sec.h / 2 - h.y) < 95) sec.discovered = true;
        sec.alpha += ((sec.discovered ? 0.14 : 1) - sec.alpha) * Math.min(1, dt * 6);
      }
      s.npcText = null;
      for (const n of ch.npcs) if (Math.hypot(n.x - h.x, n.y - 24 - h.y) < 120) s.npcText = { x: n.x, y: n.y - 102, name: n.name, line: n.lines[Math.floor(s.time / 4.2) % n.lines.length] };

      for (const e of ch.echoes) if (!e.taken && Math.hypot(e.x - h.x, e.y - h.y) < 38) {
        e.taken = true; const sv = loadSave(); if (!sv.echoesFound.includes(e.id)) writeSave({ ...sv, echoesFound: [...sv.echoesFound, e.id] });
        s.rings.push({ x: e.x, y: e.y, r: 10, maxR: 110, col: '#FFF5D6', life: 0.65 }); playSfx('echo', soundRef.current);
        grantXp(s, 30); showBanner('Memory Echo Found', e.text, 4000); onEcho?.(e);
      }
      for (const r of ch.relics) if (!r.taken && Math.hypot(r.x - h.x, r.y - h.y) < 38) {
        r.taken = true; const sv = loadSave(); if (!sv.relicsFound.includes(r.id)) writeSave({ ...sv, relicsFound: [...sv.relicsFound, r.id] });
        s.rings.push({ x: r.x, y: r.y, r: 10, maxR: 120, col: '#E8A838', life: 0.7 }); playSfx('chapter', soundRef.current);
        grantXp(s, 55); showBanner(`Relic Discovered: ${r.name}`, 'Saved in your Field Journal!', 3600);
      }

      for (const b of ch.bells) {
        b.swingV += (-b.swing * 28 - b.swingV * 2.2) * dt;
        b.swing += b.swingV * dt;
        // Touching or passing right through a hanging bell rings it automatically too!
        if (!b.rung && Math.hypot(b.x - h.x, (b.y - 20) - h.y) < 56) {
          b.rung = true;
          b.swingV = (h.dir || 1) * 6.8;
          const sv = loadSave();
          if (!sv.bellsRung.includes(b.id)) writeSave({ ...sv, bellsRung: [...sv.bellsRung, b.id] });
          h.hp = Math.min(h.maxHp, h.hp + 25);
          h.light = h.maxLight;
          grantXp(s, 35);
          s.rings.push({ x: b.x, y: b.y - 16, r: 12, maxR: 150, col: '#F5CB76', life: 0.6 });
          s.floaters.push({ x: b.x, y: b.y - 46, txt: 'BELL AWAKENED!', col: '#FFF5D6', life: 1.0 });
          playSfx('bell', soundRef.current);
        }
      }
      for (const l of ch.lanterns) l.glow = Math.max(0, l.glow - dt * 1.8);

      // Staff Slash Hitbox
      if (h.atkTimer > 0) {
        const reach = 78; const sx = h.dir > 0 ? h.x : h.x - reach;
        const dmg = h.atk + (h.combo === 3 ? 14 : 0);
        for (const p of ch.pots) if (p.alive && p.x > sx && p.x < sx + reach && Math.abs(p.y - h.y) < 48) {
          p.alive = false; h.light = Math.min(h.maxLight, h.light + 15); grantXp(s, 6); playSfx('hit', soundRef.current);
        }
        for (const b of ch.bells) if (b.x > sx - 18 && b.x < sx + reach + 18 && Math.abs(b.y - h.y) < 68 && Math.abs(b.swingV) < 2) {
          b.swingV = h.dir * 6.5;
          if (!b.rung) { b.rung = true; const sv = loadSave(); if (!sv.bellsRung.includes(b.id)) writeSave({ ...sv, bellsRung: [...sv.bellsRung, b.id] }); grantXp(s, 35); }
          h.hp = Math.min(h.maxHp, h.hp + 25); h.light = h.maxLight;
          s.rings.push({ x: b.x, y: b.y, r: 12, maxR: 150, col: '#F5CB76', life: 0.6 }); playSfx('bell', soundRef.current);
        }
        for (const e of ch.enemies) if (e.hp > 0 && !h.hitSet.has(e) && e.x > sx - 20 && e.x < sx + reach + 20 && Math.abs(e.y - h.y) < 60) {
          h.hitSet.add(e); e.hp -= dmg; e.flash = 0.14; e.stun = 0.22; s.hitstop = 0.032; s.shake = 5;
          s.floaters.push({ x: e.x, y: e.y - 26, txt: `${dmg}`, col: '#FFF5D6', life: 0.6 }); playSfx('hit', soundRef.current);
          if (e.hp <= 0) { const sv = loadSave(); writeSave({ ...sv, spiritsCleared: (sv.spiritsCleared || 0) + 1 }); grantXp(s, 28); }
        }
        if (ch.boss && ch.boss.hp > 0 && !h.hitSet.has(ch.boss) && Math.abs(ch.boss.x - (sx + reach / 2)) < 74 && Math.abs(ch.boss.y - h.y) < 90) {
          h.hitSet.add(ch.boss); ch.boss.hp -= dmg; ch.boss.flash = 0.14; s.hitstop = 0.04; s.shake = 7;
          s.floaters.push({ x: ch.boss.x, y: ch.boss.y - 54, txt: `${dmg}`, col: '#FFF5D6', life: 0.65 }); playSfx('hit', soundRef.current);
        }
      }

      // Enemies AI + MARIO STOMP BOUNCE!
      for (const e of ch.enemies) {
        if (e.hp <= 0) continue;
        if (e.flash > 0) e.flash -= dt;
        if (e.stun > 0) { e.stun -= dt; continue; }
        e.x += e.vx * dt;
        if (e.x < e.minX) e.vx = Math.abs(e.vx); if (e.x > e.maxX) e.vx = -Math.abs(e.vx);
        e.atkCd -= dt; e.telegraph = e.atkCd < 0.55 ? 1 : 0;
        if ((e.kind === 'wisp' || e.kind === 'keeper') && e.atkCd <= 0 && Math.abs(h.x - e.x) < 460) {
          e.atkCd = Math.max(1.8, 2.8 - ch.id * 0.2);
          const ang = Math.atan2(h.y - e.y, h.x - e.x);
          s.orbs.push({ x: e.x, y: e.y - 6, vx: Math.cos(ang) * 265, vy: Math.sin(ang) * 265, friendly: false, life: 3 });
        }
        // Stomp check!
        if (h.vy > 80 && Math.abs(h.x - e.x) < 28 && h.y + h.h / 2 >= e.y - 24 && h.y + h.h / 2 <= e.y + 8) {
          e.hp -= Math.round(h.atk * 1.8); e.flash = 0.16; h.vy = -390;
          s.hitstop = 0.045; s.floaters.push({ x: e.x, y: e.y - 30, txt: 'STOMP!', col: '#FFE8A3', life: 0.7 }); playSfx('parry', soundRef.current);
          if (e.hp <= 0) grantXp(s, 32);
        } else if (h.invuln <= 0 && Math.hypot(h.x - e.x, h.y - e.y) < 30) {
          hurtHero(s, e.dmg || 18, e.x);
        }
      }
      ch.enemies = ch.enemies.filter((e) => e.hp > 0);

      // Chapter Bosses (every chapter has one!)
      if (ch.boss && ch.boss.hp > 0) {
        const b = ch.boss;
        if (b.flash > 0) b.flash -= dt;
        const speed = 64 + ch.id * 12;
        b.x = Math.max(b.minX, Math.min(b.maxX, b.x + (h.x > b.x ? 1 : -1) * speed * dt));
        b.vy += GRAV * dt; b.y += b.vy * dt;
        if (b.y + 48 >= b.groundY) {
          if (b.vy > 300) {
            s.rings.push({ x: b.x, y: b.groundY - 4, r: 16, maxR: 165, col: b.color, life: 0.45 }); s.shake = 11; playSfx('bell', soundRef.current);
            if (h.onGround && Math.abs(h.x - b.x) < 160 && h.invuln <= 0) hurtHero(s, b.dmg, b.x);
          }
          b.y = b.groundY - 48; b.vy = 0;
        }
        b.jumpCd -= dt; if (b.jumpCd <= 0 && Math.abs(h.x - b.x) < 560) { b.jumpCd = Math.max(3.2, 4.6 - ch.id * 0.25); b.vy = -590; }
        b.atkCd -= dt; b.telegraph = b.atkCd < 0.65 ? 1 : 0;
        if (b.atkCd <= 0 && Math.abs(h.x - b.x) < 640) {
          b.atkCd = Math.max(1.85, 2.7 - ch.id * 0.2);
          const count = b.spread || 1;
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) / 2) * 0.22;
            const ang = Math.atan2(h.y - b.y, h.x - b.x) + off;
            s.orbs.push({ x: b.x, y: b.y - 12, vx: Math.cos(ang) * 280, vy: Math.sin(ang) * 280, friendly: false, life: 3.5 });
          }
        }
        if (h.invuln <= 0 && Math.abs(h.x - b.x) < 48 && Math.abs(h.y - b.y) < 56) hurtHero(s, b.dmg, b.x);
      } else if (ch.boss && ch.boss.hp <= 0 && !s.bossDone) {
        s.bossDone = true; grantXp(s, 110 + ch.id * 30);
        if (ch.id === CHAPTERS.length) { const sv = loadSave(); writeSave({ ...sv, wardenDefeated: true }); }
        s.rings.push({ x: ch.boss.x, y: ch.boss.y, r: 20, maxR: 320, col: '#FFF5D6', life: 0.9 });
        playSfx('chapter', soundRef.current);
        showBanner(`${ch.boss.name} Defeated!`, 'Complete all bells & enter the Sun Gate!', 4000);
      }

      for (const o of s.orbs) {
        o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt;
        if (!o.friendly && Math.hypot(o.x - h.x, o.y - h.y) < 22) { o.life = 0; hurtHero(s, 18, o.x); }
        else if (o.friendly) {
          for (const e of ch.enemies) if (e.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 30) { e.hp -= 55; o.life = 0; playSfx('hit', soundRef.current); }
          if (ch.boss && ch.boss.hp > 0 && Math.hypot(o.x - ch.boss.x, o.y - ch.boss.y) < 58) { ch.boss.hp -= 56; ch.boss.flash = 0.2; o.life = 0; playSfx('hit', soundRef.current); }
        }
      }
      s.orbs = s.orbs.filter((o) => o.life > 0);

      // Required Mission Check (ALL Bells rung AND Boss defeated!)
      const bellsDone = ch.bells.filter((b) => b.rung).length;
      const bossDead = !ch.boss || ch.boss.hp <= 0;
      const gateOpen = bellsDone >= ch.bells.length && bossDead;
      const nearGate = Math.hypot(h.x - ch.gateX, h.y - (ch.gateY - 40)) < 90;
      if (nearGate && !gateOpen) {
        s.gateHint = !bossDead
          ? `Defeat ${ch.boss.name} first!`
          : `Ring ${ch.bells.length - bellsDone} more Bell${ch.bells.length - bellsDone > 1 ? 's' : ''} behind you!`;
      } else {
        s.gateHint = null;
      }
      if (!s.ended && gateOpen && Math.hypot(h.x - ch.gateX, h.y - (ch.gateY - 40)) < 64) {
        s.ended = true; playSfx('chapter', soundRef.current);
        const sv = loadSave(); writeSave({ ...sv, chapterUnlocked: Math.min(CHAPTERS.length, Math.max(sv.chapterUnlocked || 1, ch.id + 1)), lastChapter: Math.min(CHAPTERS.length, ch.id + 1) });
        if (ch.id >= CHAPTERS.length) setVictory(true); else onChapterClear?.(ch.id + 1);
      }

      const targetCam = Math.max(0, Math.min(ch.width - W, h.x - W * 0.36 + h.dir * 52));
      s.camX += (targetCam - s.camX) * Math.min(1, dt * 5.2);
      const targetZ = ch.boss && ch.boss.hp > 0 && Math.abs(h.x - ch.boss.x) < 520 ? 0.93 : 1;
      s.zoom += (targetZ - s.zoom) * Math.min(1, dt * 2.5);

      s.sparks.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 280 * dt; p.life -= dt; });
      s.sparks = s.sparks.filter((p) => p.life > 0);
      s.rings.forEach((r) => { r.r += (r.maxR - r.r) * Math.min(1, dt * 7.5); r.life -= dt; });
      s.rings = s.rings.filter((r) => r.life > 0);
      s.floaters.forEach((f) => { f.y -= 32 * dt; f.life -= dt; });
      s.floaters = s.floaters.filter((f) => f.life > 0);

      hudT += dt;
      if (hudT > 0.1) {
        hudT = 0; const sv = loadSave();
        onHud?.({
          chapter: ch.id, title: ch.title, hp: Math.ceil(h.hp), maxHp: h.maxHp, lives: h.lives,
          light: Math.floor(h.light), level: sv.heroLevel || 1, shards: sv.shards || 0,
          bellsDone, bellsTotal: ch.bells.length, bossDead, gateOpen,
          bossName: ch.boss && ch.boss.hp > 0 ? ch.boss.name : '',
          bossHp: Math.max(0, ch.boss?.hp || 0), bossMax: ch.boss?.maxHp || 0,
        });
      }
    };

    const draw = () => {
      const s = stateRef.current; if (!s) return;
      const ch = s.ch, h = s.hero;
      ctx.save();
      if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);

      const sg = ctx.createLinearGradient(0, 0, 0, H);
      sg.addColorStop(0, ch.skyTop); sg.addColorStop(0.56, ch.skyMid); sg.addColorStop(1, ch.skyBot);
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);

      const sx = W * ch.sunX - s.camX * 0.03, sy = H * ch.sunY;
      const sr = ctx.createRadialGradient(sx, sy, 12, sx, sy, 160);
      sr.addColorStop(0, ch.sunColor); sr.addColorStop(0.35, 'rgba(255,243,205,0.45)'); sr.addColorStop(1, 'rgba(255,243,205,0)');
      ctx.fillStyle = sr; ctx.beginPath(); ctx.arc(sx, sy, 160, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ch.sunColor; ctx.beginPath(); ctx.arc(sx, sy, 36, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = 'rgba(255, 248, 224, 0.09)';
      for (let i = 0; i < 4; i++) {
        const bx = ((i * 340 - s.camX * 0.08 + s.time * 6) % (W + 400)) - 120;
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 110, 0); ctx.lineTo(bx - 160, H); ctx.lineTo(bx - 250, H); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 250, 238, 0.55)';
      for (const c of s.clouds) {
        ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, c.h / 2); ctx.fill();
        ctx.beginPath(); ctx.arc(c.x + c.w * 0.35, c.y, c.h * 0.65, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(c.x + c.w * 0.65, c.y - 4, c.h * 0.55, 0, Math.PI * 2); ctx.fill();
      }

      const drawHills = (col, mult, baseY, amp, freq) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 28) ctx.lineTo(x, baseY - Math.abs(Math.sin((x + s.camX * mult) * freq)) * amp);
        ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      };
      drawHills(ch.farHill, 0.08, 430, 110, 0.0028);
      drawHills(ch.midHill, 0.16, 470, 82, 0.0041);
      drawHills(ch.nearHill, 0.28, 520, 56, 0.0055);

      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(s.zoom, s.zoom); ctx.translate(-W / 2 - s.camX, -H / 2);

      // Platforms (with crumble shake!)
      for (const pl of ch.platforms) {
        if (!pl.active) continue;
        const jx = pl.shakeT > 0 ? Math.sin(s.time * 48) * 3 : 0;
        ctx.fillStyle = ch.stoneDark; ctx.beginPath(); ctx.roundRect(pl.x + jx + 5, pl.y + 6, pl.w, pl.h, 8); ctx.fill();
        ctx.fillStyle = pl.crumble ? '#B87A56' : ch.stone; ctx.beginPath(); ctx.roundRect(pl.x + jx, pl.y, pl.w, pl.h, 8); ctx.fill();
        if (pl.grass) {
          ctx.fillStyle = pl.crumble ? '#D99B52' : ch.grass; ctx.beginPath(); ctx.roundRect(pl.x + jx - 2, pl.y - 2, pl.w + 4, 15, 7); ctx.fill();
          ctx.fillStyle = pl.crumble ? '#F5CB76' : ch.grassLight; ctx.fillRect(pl.x + jx + 4, pl.y - 1, pl.w - 8, 5);
        }
      }

      // Grass
      ctx.strokeStyle = ch.grassLight; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      for (const g of s.grassBlades) {
        if (!g.pl.active) continue;
        const ox = g.pl.moving ? g.pl.x - g.pl.baseX : 0;
        ctx.beginPath(); ctx.moveTo(g.x + ox, g.y); ctx.quadraticCurveTo(g.x + ox + g.lean * 0.5, g.y - g.h * 0.5, g.x + ox + g.lean, g.y - g.h); ctx.stroke();
      }

      // Spikes (Thorns!)
      for (const sk of ch.spikes) {
        ctx.fillStyle = '#5A2A22';
        for (let sx2 = sk.x; sx2 < sk.x + sk.w - 8; sx2 += 16) {
          ctx.beginPath(); ctx.moveTo(sx2, sk.y + 18); ctx.lineTo(sx2 + 8, sk.y - 2); ctx.lineTo(sx2 + 16, sk.y + 18); ctx.closePath(); ctx.fill();
        }
      }

      // Rolling Ember Boulders
      for (const bd of ch.boulders) {
        ctx.save(); ctx.translate(bd.x, bd.y); ctx.rotate(s.time * 6 * Math.sign(bd.vx));
        ctx.fillStyle = '#4A2C22'; ctx.strokeStyle = '#F28B50'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F5CB76'; ctx.fillRect(-5, -5, 10, 10); ctx.restore();
      }

      // Swinging Pendulum Blades
      for (const pd of ch.pendulums) {
        if (pd.bx === undefined) continue;
        ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(pd.x, pd.y); ctx.lineTo(pd.bx, pd.by); ctx.stroke();
        ctx.save(); ctx.translate(pd.bx, pd.by);
        ctx.fillStyle = '#2A211B'; ctx.strokeStyle = '#E8A838'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // Coins / Sun Shards
      for (const cn of ch.coins) {
        if (cn.taken) continue;
        const cy = cn.y + Math.sin(s.time * 5 + cn.x) * 4;
        ctx.save(); ctx.shadowColor = '#F5CB76'; ctx.shadowBlur = 10; ctx.fillStyle = '#FFE599';
        ctx.beginPath(); ctx.arc(cn.x, cy, 8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }

      // Lanterns
      for (const l of ch.lanterns) {
        const near = mode === 'play' && Math.hypot(l.x - h.x, l.y - h.y) < 330;
        const bob = Math.sin(s.time * 2.4 + l.x * 0.03) * 4;
        ctx.save(); ctx.translate(l.x, l.y + bob);
        if (near) { ctx.strokeStyle = 'rgba(255,240,180,0.75)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
        ctx.shadowColor = '#F5B841'; ctx.shadowBlur = 18 + l.glow * 18; ctx.fillStyle = '#FFE8A3';
        ctx.beginPath(); ctx.roundRect(-10, -13, 20, 26, 7); ctx.fill();
        ctx.fillStyle = '#C85A3A'; ctx.fillRect(-11, -15, 22, 4); ctx.fillRect(-9, 11, 18, 4); ctx.restore();
      }

      // Bells
      for (const b of ch.bells) {
        ctx.save(); ctx.translate(b.x, b.y - 38); ctx.rotate(b.swing);
        ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 16); ctx.stroke();
        ctx.shadowColor = b.rung ? '#F5CB76' : '#FFE8A3'; ctx.shadowBlur = b.rung ? 18 : 8 + Math.sin(s.time * 5) * 4;
        ctx.fillStyle = b.rung ? '#F5CB76' : '#C88D52';
        ctx.beginPath(); ctx.moveTo(-14, 34); ctx.quadraticCurveTo(-12, 14, 0, 14); ctx.quadraticCurveTo(12, 14, 14, 34); ctx.closePath(); ctx.fill(); ctx.restore();
        if (!b.rung) {
          ctx.fillStyle = '#FFF5D6'; ctx.font = 'bold 10px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('RING', b.x, b.y - 48 + Math.sin(s.time * 4) * 3);
        }
      }

      // Secrets
      for (const sec of ch.secrets) {
        ctx.save(); ctx.globalAlpha = sec.alpha; ctx.fillStyle = ch.stone; ctx.fillRect(sec.x, sec.y, sec.w, sec.h);
        ctx.strokeStyle = 'rgba(255,240,200,0.4)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(sec.x + 18, sec.y + 12); ctx.lineTo(sec.x + 34, sec.y + 42); ctx.lineTo(sec.x + 22, sec.y + 78); ctx.stroke(); ctx.restore();
      }

      // Echoes, Relics, Pots, NPCs
      for (const e of ch.echoes) if (!e.taken) {
        const ey = e.y + Math.sin(s.time * 3 + e.x) * 6;
        ctx.save(); ctx.shadowColor = '#FFF5D6'; ctx.shadowBlur = 20; ctx.fillStyle = '#FFF9E8';
        ctx.beginPath(); ctx.arc(e.x, ey, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      for (const r of ch.relics) if (!r.taken) {
        ctx.save(); ctx.translate(r.x, r.y + Math.sin(s.time * 2.8) * 5); ctx.rotate(s.time * 1.2);
        ctx.fillStyle = '#F5CB76'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(10, 0); ctx.lineTo(0, 12); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      for (const p of ch.pots) if (p.alive) {
        ctx.fillStyle = '#C85A3A'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 11, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7A3420'; ctx.fillRect(p.x - 7, p.y - 9, 14, 5);
      }
      for (const n of ch.npcs) {
        ctx.fillStyle = n.color; ctx.beginPath(); ctx.moveTo(n.x - 14, n.y); ctx.lineTo(n.x - 6, n.y - 34); ctx.lineTo(n.x + 6, n.y - 34); ctx.lineTo(n.x + 14, n.y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#2A211B'; ctx.beginPath(); ctx.arc(n.x, n.y - 40, 8, 0, Math.PI * 2); ctx.fill();
      }

      // Gate
      const gateOpen = ch.bells.every((b) => b.rung) && (!ch.boss || ch.boss.hp <= 0);
      ctx.save(); ctx.translate(ch.gateX, ch.gateY);
      ctx.strokeStyle = gateOpen ? ch.accent : '#6B6560'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(0, -40, 42, Math.PI, 0); ctx.lineTo(42, 0); ctx.moveTo(-42, -40); ctx.lineTo(-42, 0); ctx.stroke();
      if (gateOpen) {
        ctx.fillStyle = ch.sunColor; ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(0, -40, 36, Math.PI, 0); ctx.lineTo(36, 0); ctx.lineTo(-36, 0); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = '#FFF5D6'; ctx.font = 'bold 12px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('NEXT CHAPTER →', 0, -96 + Math.sin(s.time * 4) * 3);
      } else if (s.gateHint) {
        ctx.fillStyle = 'rgba(42,33,27,0.88)'; ctx.beginPath(); ctx.roundRect(-115, -124, 230, 32, 10); ctx.fill();
        ctx.fillStyle = '#FFE8A3'; ctx.font = 'bold 11px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`🔒 ${s.gateHint}`, 0, -104);
      }
      ctx.restore();

      // Enemies
      for (const e of ch.enemies) {
        ctx.save(); ctx.translate(e.x, e.y);
        ctx.fillStyle = e.flash > 0 ? '#FFF9E8' : e.telegraph > 0 ? '#FFFFFF' : '#241F29';
        ctx.beginPath(); ctx.arc(0, 0, e.kind === 'keeper' ? 22 : 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = e.telegraph > 0 ? '#E8A838' : '#FFE8A3';
        ctx.beginPath(); ctx.arc(-5, -3, 3, 0, Math.PI * 2); ctx.arc(5, -3, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-16, -30, 32, 4);
        ctx.fillStyle = '#FB7185'; ctx.fillRect(-16, -30, 32 * Math.max(0, e.hp / e.maxHp), 4);
        ctx.restore();
      }

      // Boss
      if (ch.boss && ch.boss.hp > 0) {
        const b = ch.boss;
        ctx.save(); ctx.translate(b.x, b.y);
        ctx.shadowColor = b.telegraph > 0 ? '#FFFFFF' : b.color; ctx.shadowBlur = 24;
        ctx.fillStyle = b.flash > 0 ? '#FFF9E8' : '#241F29';
        ctx.beginPath(); ctx.moveTo(-42, 46); ctx.quadraticCurveTo(-38, -42, 0, -46); ctx.quadraticCurveTo(38, -42, 42, 46); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = b.color; ctx.lineWidth = 3.5; ctx.stroke();
        ctx.fillStyle = b.telegraph > 0 ? '#FFFFFF' : b.color;
        ctx.beginPath(); ctx.arc(-14, -8, 6, 0, Math.PI * 2); ctx.arc(14, -8, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }

      if (h.grappleLine) {
        ctx.save(); ctx.strokeStyle = '#FFE8A3'; ctx.lineWidth = 3; ctx.globalAlpha = h.grappleLine.life * 3.5;
        ctx.beginPath(); ctx.moveTo(h.x, h.y - 6); ctx.lineTo(h.grappleLine.x, h.grappleLine.y); ctx.stroke(); ctx.restore();
      }
      ctx.save(); ctx.strokeStyle = '#C85A3A'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(h.scarf[0].x, h.scarf[0].y); for (let i = 1; i < h.scarf.length; i++) ctx.lineTo(h.scarf[i].x, h.scarf[i].y); ctx.stroke(); ctx.restore();

      ctx.save(); ctx.translate(h.x, h.y + h.h / 2); ctx.scale(h.sx, h.sy); ctx.translate(0, -h.h / 2);
      if (h.invuln > 0 && Math.floor(s.time * 16) % 2 === 0 && mode === 'play') ctx.globalAlpha = 0.6;
      ctx.fillStyle = '#2A211B'; ctx.beginPath(); ctx.moveTo(-13, 20); ctx.lineTo(-8, -10); ctx.lineTo(8, -10); ctx.lineTo(13, 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FAF3E3'; ctx.beginPath(); ctx.arc(0, -15, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C85A3A'; ctx.fillRect(-10, -21, 20, 4);
      if (h.atkTimer <= 0) {
        ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(h.dir * 8, 12); ctx.lineTo(h.dir * 18, -18); ctx.stroke();
        ctx.fillStyle = '#FFE8A3'; ctx.beginPath(); ctx.arc(h.dir * 18, -18, 4.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.shadowColor = '#FFE8A3'; ctx.shadowBlur = 18; ctx.strokeStyle = '#FFF5D6'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); if (h.dir > 0) ctx.arc(4, 0, 56, -1.25, 0.9); else ctx.arc(-4, 0, 56, Math.PI - 0.9, Math.PI + 1.25); ctx.stroke();
      }
      ctx.restore();

      for (const o of s.orbs) { ctx.fillStyle = o.friendly ? '#FFE8A3' : '#241F29'; ctx.strokeStyle = o.friendly ? '#FFF9E8' : '#E8A838'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(o.x, o.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      for (const r of s.rings) { ctx.globalAlpha = Math.max(0, r.life * 2); ctx.strokeStyle = r.col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1;
      for (const sp of s.sparks) { ctx.globalAlpha = Math.max(0, sp.life * 2); ctx.fillStyle = sp.col; ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      for (const f of s.floaters) { ctx.globalAlpha = Math.max(0, f.life); ctx.font = 'bold 14px Cormorant Garamond, serif'; ctx.textAlign = 'center'; ctx.fillStyle = f.col; ctx.fillText(f.txt, f.x, f.y); }
      ctx.globalAlpha = 1;

      if (s.npcText) {
        const n = s.npcText; const tw = Math.min(340, Math.max(220, n.line.length * 6.2));
        ctx.fillStyle = 'rgba(250,243,227,0.92)'; ctx.strokeStyle = 'rgba(91,70,54,0.35)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(n.x - tw / 2, n.y - 42, tw, 46, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#C85A3A'; ctx.font = 'bold 10px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n.name.toUpperCase(), n.x, n.y - 26);
        ctx.fillStyle = '#2A211B'; ctx.font = 'italic 13px Cormorant Garamond, serif'; ctx.fillText(n.line, n.x, n.y - 8);
      }
      ctx.restore();

      ctx.fillStyle = ch.petal;
      for (const pt of s.petals) { ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot); ctx.globalAlpha = 0.78; ctx.beginPath(); ctx.ellipse(0, 0, pt.r * 1.4, pt.r * 0.65, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      ctx.globalAlpha = 1; ctx.restore();
    };

    const tick = (now) => {
      if (!lastRef.current) lastRef.current = now;
      const dt = Math.min(0.033, (now - lastRef.current) / 1000);
      lastRef.current = now;
      update(dt); draw();
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [mode, showBanner, onChapterClear, onEcho, onHud, grantXp]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#2A211B] select-none touch-none overflow-hidden" onMouseDown={() => { if (mode === 'play') doSlash(); }}>
      <canvas ref={canvasRef} width={W} height={H} className="w-full h-full object-cover block" />

      {banner && mode === 'play' && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 max-w-md w-[90%] text-center solis-paper rounded-2xl px-5 py-2.5">
          <div className="solis-serif text-lg sm:text-xl font-bold text-ink">{banner.title}</div>
          {banner.sub && <div className="solis-serif italic text-xs sm:text-sm text-umber">{banner.sub}</div>}
        </div>
      )}

      {fallen && (
        <div className="absolute inset-0 bg-[#2A211B]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="solis-paper max-w-sm w-full rounded-3xl p-7 text-center space-y-4">
            <div className="text-xs uppercase tracking-[0.26em] text-terracotta font-semibold">Lantern Extinguished</div>
            <h2 className="solis-serif text-3xl font-bold text-ink">Fallen in Chapter {chapterId}</h2>
            <p className="solis-serif italic text-sm text-umber">Your XP &amp; echoes stay saved — try again with sharper timing.</p>
            <div className="flex justify-center gap-3 pt-1">
              <button type="button" onClick={() => initWorld(chapterId)} className="solis-pill">Retry Chapter</button>
              <button type="button" onClick={onExit} className="solis-glass">Home</button>
            </div>
          </div>
        </div>
      )}

      {victory && (
        <div className="absolute inset-0 bg-[#2A211B]/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="solis-paper max-w-md w-full rounded-3xl p-8 text-center space-y-4">
            <div className="text-xs uppercase tracking-[0.26em] text-terracotta font-semibold">Pilgrimage Complete</div>
            <h2 className="solis-serif text-4xl font-bold text-ink">The Sun Rises Again</h2>
            <p className="solis-serif italic text-base text-umber">All twelve Guardians have bowed and Solstice Zenith sings across the sky.</p>
            <div className="flex justify-center gap-3 pt-2">
              <button type="button" onClick={() => initWorld(1)} className="solis-pill">Ascend Again</button>
              <button type="button" onClick={onExit} className="solis-glass">Home</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
