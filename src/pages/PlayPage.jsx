import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Home, BookOpen, Volume2, VolumeX, Maximize2, Minimize2, Heart, Sword, Zap, Sparkles, Plus, ArrowUp } from 'lucide-react';
import { SolisCanvas } from '../engine/SolisCanvas';
import { CHAPTERS } from '../lib/worldData';

export function PlayPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const shellRef = useRef(null);

  const chapterId = Math.max(1, Math.min(CHAPTERS.length, parseInt(params.get('ch') || '1', 10) || 1));
  const [soundOn, setSoundOn] = useState(params.get('sound') !== '0');
  const [isFs, setIsFs] = useState(true);
  const [hud, setHud] = useState({
    chapter: chapterId, title: CHAPTERS[chapterId - 1].title,
    hp: 100, maxHp: 100, lives: 3, light: 100, level: 1, shards: 0,
    bellsDone: 0, bellsTotal: CHAPTERS[chapterId - 1].bells.length, bossDead: false, gateOpen: false,
    bossName: '', bossHp: 0, bossMax: 0,
  });

  const handleHud = useCallback((next) => setHud(next), []);
  const handleChapterClear = useCallback((nextCh) => setParams({ ch: String(nextCh), sound: soundOn ? '1' : '0' }), [setParams, soundOn]);

  const toggleFs = useCallback(() => {
    setIsFs((prev) => {
      const next = !prev;
      try {
        if (next && shellRef.current && !document.fullscreenElement && shellRef.current.requestFullscreen) shellRef.current.requestFullscreen().catch(() => {});
        else if (!next && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onK = (e) => { if (e.code === 'KeyF') toggleFs(); if (e.code === 'Escape') setIsFs(false); };
    window.addEventListener('keydown', onK);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onK); };
  }, [toggleFs]);

  const dispatchKey = (code, down = true) => {
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  };

  return (
    <div ref={shellRef} className={isFs ? 'fixed inset-0 z-50 w-screen h-screen bg-[#2A211B] overflow-hidden' : 'relative w-full h-screen bg-[#2A211B] overflow-hidden'}>
      <SolisCanvas mode="play" chapterId={chapterId} soundOn={soundOn} onHud={handleHud} onChapterClear={handleChapterClear} onExit={() => navigate('/')} />

      {/* Top-Left Minimal Vitality + Mission Tracker */}
      <div className="pointer-events-none absolute top-4 left-4 flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#2A211B]/80 border border-[#F5CB76]/60 px-2 py-0.5 text-[10px] font-bold text-[#FFE8A3]">LV {hud.level}</span>
          <div className="w-32 sm:w-40 h-2.5 rounded-full bg-[#2A211B]/60 border border-[#FAF3E3]/40 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#C85A3A] to-[#F2B857] transition-all" style={{ width: `${(hud.hp / hud.maxHp) * 100}%` }} />
          </div>
          <span className="inline-flex items-center gap-0.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart key={i} className={`w-3.5 h-3.5 ${i < hud.lives ? 'text-rose-400 fill-rose-400' : 'text-[#2A211B]/50'}`} />
            ))}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-24 sm:w-28 h-1.5 rounded-full bg-[#2A211B]/50 border border-[#FFF5D6]/35 overflow-hidden">
            <div className="h-full bg-[#FFF5D6] transition-all" style={{ width: `${hud.light}%` }} />
          </div>
          <span className="text-[10px] font-bold text-[#FFE8A3] drop-shadow">◆ {hud.shards}</span>
        </div>
        <div className="rounded-full bg-[#2A211B]/65 border border-[#FAF3E3]/25 px-3 py-1 text-[10px] font-semibold text-[#FAF3E3] backdrop-blur-sm self-start">
          {hud.gateOpen ? '✓ Gate Open — Enter East!' : `Mission: Bells ${hud.bellsDone}/${hud.bellsTotal} • ${hud.bossDead ? 'Boss ✓' : 'Defeat Boss'}`}
        </div>
      </div>

      {/* Top-Right Minimal Corner Icons */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5">
        <button type="button" onClick={toggleFs} className="solis-glass p-2" aria-label="Fullscreen">{isFs ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}</button>
        <button type="button" onClick={() => setSoundOn((v) => !v)} className="solis-glass p-2" aria-label="Sound">{soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-60" />}</button>
        <Link to="/journal" className="solis-glass p-2" title="Field Journal"><BookOpen className="w-3.5 h-3.5" /></Link>
        <Link to="/" className="solis-glass p-2" title="Home"><Home className="w-3.5 h-3.5" /></Link>
      </div>

      {/* Boss Bar */}
      {hud.bossMax > 0 && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 w-72 max-w-[78%] text-center space-y-1">
          <div className="solis-serif text-sm font-bold tracking-[0.2em] text-[#FFF5D6] drop-shadow uppercase">{hud.bossName}</div>
          <div className="h-2.5 rounded-full bg-[#2A211B]/75 border border-[#F5CB76]/70 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#C85A3A] via-[#F2B857] to-[#FFF5D6] transition-all" style={{ width: `${(hud.bossHp / hud.bossMax) * 100}%` }} />
          </div>
        </div>
      )}

      {/* BGMI-STYLE BOTTOM-LEFT MOVEMENT PAD */}
      <div className="absolute left-4 bottom-5 flex items-center gap-2.5 select-none">
        <button
          type="button"
          onMouseDown={(e) => { e.stopPropagation(); dispatchKey('ArrowLeft', true); }}
          onMouseUp={() => dispatchKey('ArrowLeft', false)}
          onMouseLeave={() => dispatchKey('ArrowLeft', false)}
          onTouchStart={(e) => { e.stopPropagation(); dispatchKey('ArrowLeft', true); }}
          onTouchEnd={() => dispatchKey('ArrowLeft', false)}
          className="w-14 h-14 rounded-full bg-[#2A211B]/55 backdrop-blur-md border-2 border-[#FAF3E3]/45 text-[#FAF3E3] text-lg font-bold flex items-center justify-center active:scale-95 transition"
          aria-label="Move Left"
        >
          ◀
        </button>
        <button
          type="button"
          onMouseDown={(e) => { e.stopPropagation(); dispatchKey('ArrowRight', true); }}
          onMouseUp={() => dispatchKey('ArrowRight', false)}
          onMouseLeave={() => dispatchKey('ArrowRight', false)}
          onTouchStart={(e) => { e.stopPropagation(); dispatchKey('ArrowRight', true); }}
          onTouchEnd={() => dispatchKey('ArrowRight', false)}
          className="w-14 h-14 rounded-full bg-[#2A211B]/55 backdrop-blur-md border-2 border-[#FAF3E3]/45 text-[#FAF3E3] text-lg font-bold flex items-center justify-center active:scale-95 transition"
          aria-label="Move Right"
        >
          ▶
        </button>
      </div>

      {/* BGMI-STYLE BOTTOM-RIGHT RADIAL THUMB CLUSTER! */}
      <div className="absolute right-4 bottom-4 w-48 h-44 select-none">
        {/* Primary Large Attack Button (BGMI Fire position!) */}
        <button
          type="button"
          onMouseDown={(e) => { e.stopPropagation(); dispatchKey('KeyA', true); }}
          onTouchStart={(e) => { e.stopPropagation(); dispatchKey('KeyA', true); }}
          className="absolute right-1 bottom-1 w-20 h-20 rounded-full bg-[#C85A3A]/90 border-2 border-[#FFF5D6] text-[#FFF5D6] shadow-2xl flex flex-col items-center justify-center active:scale-90 transition"
        >
          <Sword className="w-6 h-6" />
          <span className="text-[9px] font-extrabold tracking-wider mt-0.5">SLASH [A]</span>
        </button>

        {/* Jump Arc (Top Right — BGMI Jump position!) */}
        <button
          type="button"
          onMouseDown={(e) => { e.stopPropagation(); dispatchKey('Space', true); }}
          onTouchStart={(e) => { e.stopPropagation(); dispatchKey('Space', true); }}
          className="absolute right-2 top-1 w-14 h-14 rounded-full bg-[#2A211B]/70 backdrop-blur-md border-2 border-[#F5CB76]/80 text-[#FFE8A3] flex flex-col items-center justify-center active:scale-90 transition"
        >
          <ArrowUp className="w-4 h-4" />
          <span className="text-[8px] font-bold">JUMP</span>
        </button>

        {/* Grapple Dash Arc (Upper Left — BGMI Crouch/Vault position!) */}
        <button
          type="button"
          onMouseDown={(e) => { e.stopPropagation(); dispatchKey('KeyW', true); }}
          onTouchStart={(e) => { e.stopPropagation(); dispatchKey('KeyW', true); }}
          className="absolute left-3 top-3 w-14 h-14 rounded-full bg-[#2A211B]/70 backdrop-blur-md border-2 border-sky-300/75 text-sky-200 flex flex-col items-center justify-center active:scale-90 transition"
        >
          <Zap className="w-4 h-4" />
          <span className="text-[8px] font-bold">[W] DASH</span>
        </button>

        {/* Sun Pulse Arc (Mid Left) */}
        <button
          type="button"
          onMouseDown={(e) => { e.stopPropagation(); dispatchKey('KeyS', true); }}
          onTouchStart={(e) => { e.stopPropagation(); dispatchKey('KeyS', true); }}
          disabled={hud.light < 30}
          className="absolute left-0 bottom-12 w-12 h-12 rounded-full bg-[#2A211B]/70 backdrop-blur-md border border-amber-300/75 text-amber-200 disabled:opacity-40 flex flex-col items-center justify-center active:scale-90 transition"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold">[S]</span>
        </button>

        {/* Mend / Heal Arc (Bottom Left — BGMI Medkit position!) */}
        <button
          type="button"
          onMouseDown={(e) => { e.stopPropagation(); dispatchKey('KeyD', true); }}
          onTouchStart={(e) => { e.stopPropagation(); dispatchKey('KeyD', true); }}
          disabled={hud.light < 40}
          className="absolute left-12 bottom-0 w-12 h-12 rounded-full bg-[#2A211B]/70 backdrop-blur-md border border-emerald-400/75 text-emerald-200 disabled:opacity-40 flex flex-col items-center justify-center active:scale-90 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold">[D]</span>
        </button>
      </div>
    </div>
  );
}
