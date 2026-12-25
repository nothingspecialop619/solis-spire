// Procedural pentatonic wind-chime & resonant bell soundscape (zero external audio files)
let ctx = null;
let ambTimer = null;
const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

function ac() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx?.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function chime(freq, dur = 1.1, vol = 0.035, type = 'sine', slide = null) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(50, slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}

export function startAmbientChimes(enabled) {
  stopAmbientChimes();
  if (!enabled) return;
  ambTimer = setInterval(() => {
    const f = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
    chime(f, 2.2, 0.016, 'sine');
    if (Math.random() < 0.35) {
      setTimeout(() => chime(f * 1.5, 1.8, 0.01, 'triangle'), 280);
    }
  }, 2400);
}

export function stopAmbientChimes() {
  if (ambTimer) { clearInterval(ambTimer); ambTimer = null; }
}

export function playSfx(id, on = true) {
  if (!on) return;
  switch (id) {
    case 'jump':    chime(290, 0.16, 0.032, 'sine', 540); break;
    case 'walljump':chime(360, 0.14, 0.035, 'triangle', 640); break;
    case 'dash':    chime(480, 0.18, 0.03, 'triangle', 170); break;
    case 'lantern': chime(659.25, 0.65, 0.045, 'sine'); setTimeout(() => chime(987.77, 0.85, 0.03, 'sine'), 65); break;
    case 'slash':   chime(560, 0.1, 0.022, 'sawtooth', 190); break;
    case 'hit':     chime(200, 0.11, 0.045, 'triangle', 92); break;
    case 'parry':
      chime(1046.5, 0.9, 0.06, 'sine');
      chime(1318.5, 0.75, 0.04, 'triangle');
      break;
    case 'bell':
      chime(329.63, 1.9, 0.055, 'sine');
      chime(659.25, 1.4, 0.028, 'triangle');
      break;
    case 'echo':
      [392, 493.88, 587.33, 783.99].forEach((f, i) => setTimeout(() => chime(f, 1.2, 0.032, 'sine'), i * 110));
      break;
    case 'pulse':   chime(220, 0.45, 0.05, 'triangle', 520); break;
    case 'hurt':    chime(165, 0.22, 0.05, 'sawtooth', 72); break;
    case 'chapter':
      [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => setTimeout(() => chime(f, 1.4, 0.04, 'sine'), i * 95));
      break;
    default: break;
  }
}
