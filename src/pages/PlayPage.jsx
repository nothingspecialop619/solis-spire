import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Home, BookOpen, Volume2, VolumeX, Maximize2, Minimize2, Sparkles } from 'lucide-react';
import { SolisCanvas } from '../engine/SolisCanvas';
import { CHAPTERS } from '../lib/worldData';

export function PlayPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const shellRef = useRef(null);

  const chapterId = Math.max(1, Math.min(CHAPTERS.length, parseInt(params.get('ch') || '1', 10) || 1));
  const [soundOn, setSoundOn] = useState(params.get('sound') !== '0');
  const [isFs, setIsFs] = useState(true); // Always opens in full-bleed theater mode!
  const [hud, setHud] = useState({
    chapter: chapterId,
    title: CHAPTERS[chapterId - 1].title,
    hp: 100,
    maxHp: 100,
    light: 100,
    echoes: 0,
    relics: 0,
    bossName: '',
    bossHp: 0,
    bossMax: 0,
  });

  const handleHud = useCallback((next) => setHud(next), []);
  const handleChapterClear = useCallback((nextCh) => {
    setParams({ ch: String(nextCh), sound: soundOn ? '1' : '0' });
  }, [setParams, soundOn]);

  const toggleFs = useCallback(() => {
    setIsFs((prev) => {
      const next = !prev;
      try {
        if (next && shellRef.current && !document.fullscreenElement && shellRef.current.requestFullscreen) {
          shellRef.current.requestFullscreen().catch(() => {});
        } else if (!next && document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onK = (e) => {
      if (e.code === 'KeyF') toggleFs();
      if (e.code === 'Escape') setIsFs(false);
    };
    window.addEventListener('keydown', onK);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onK);
    };
  }, [toggleFs]);

  const dispatchKey = (code, down = true) => {
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  };

  return (
    <div
      ref={shellRef}
      className={isFs ? 'fixed inset-0 z-50 w-screen h-screen bg-[#2A211B] overflow-hidden' : 'relative w-full h-screen bg-[#2A211B] overflow-hidden'}
    >
      {/* Full-bleed living game canvas */}
      <SolisCanvas
        mode="play"
        chapterId={chapterId}
        soundOn={soundOn}
        onHud={handleHud}
        onChapterClear={handleChapterClear}
        onExit={() => navigate('/')}
      />

      {/* Diegetic Minimal Top-Left Corner Vitality (NO dark SaaS bar!) */}
      <div className="pointer-events-none absolute top-4 left-4 flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <div className="w-32 sm:w-40 h-2.5 rounded-full bg-[#2A211B]/55 backdrop-blur-sm border border-[#FAF3E3]/40 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#C85A3A] to-[#F2B857] transition-all" style={{ width: `${(hud.hp / hud.maxHp) * 100}%` }} />
          </div>
          <span className="solis-serif text-xs font-bold tracking-wider text-[#FAF3E3] drop-shadow">
            {hud.chapter}. {hud.title}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-24 sm:w-28 h-1.5 rounded-full bg-[#2A211B]/45 border border-[#FFF5D6]/35 overflow-hidden">
            <div className="h-full bg-[#FFF5D6] transition-all" style={{ width: `${hud.light}%` }} />
          </div>
          <span className="text-[10px] font-semibold tracking-wider text-[#FFF5D6] drop-shadow inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> {hud.echoes} • {hud.relics}
          </span>
        </div>
      </div>

      {/* Minimal Top-Right Corner Icons */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5">
        <button type="button" onClick={toggleFs} className="solis-glass p-2" aria-label="Fullscreen" title="Fullscreen (F)">
          {isFs ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
        <button type="button" onClick={() => setSoundOn((v) => !v)} className="solis-glass p-2" aria-label="Sound">
          {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-60" />}
        </button>
        <Link to="/journal" className="solis-glass p-2" title="Field Journal" aria-label="Field Journal">
          <BookOpen className="w-3.5 h-3.5" />
        </Link>
        <Link to="/" className="solis-glass p-2" title="Home" aria-label="Home">
          <Home className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Boss Bar (appears only during Eclipse Bell-Warden duel) */}
      {hud.bossMax > 0 && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 w-72 max-w-[78%] text-center space-y-1">
          <div className="solis-serif text-sm font-bold tracking-[0.2em] text-[#FFF5D6] drop-shadow uppercase">
            {hud.bossName}
          </div>
          <div className="h-2.5 rounded-full bg-[#2A211B]/70 border border-[#F5CB76]/60 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#C85A3A] via-[#F2B857] to-[#FFF5D6] transition-all" style={{ width: `${(hud.bossHp / hud.bossMax) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Subtle Floating Right-Edge Action Chips (keeps main screen 100% clear!) */}
      <div className="hidden md:flex absolute right-4 bottom-4 flex-col gap-1.5 items-end">
        {[
          { code: 'KeyA', key: 'A', label: 'Staff / Parry' },
          { code: 'KeyW', key: 'W', label: 'Lantern Dash' },
          { code: 'KeyS', key: 'S', label: 'Sun Pulse' },
          { code: 'KeyD', key: 'D', label: 'Mend Light' },
        ].map((btn) => (
          <button
            key={btn.code}
            type="button"
            onMouseDown={(e) => { e.stopPropagation(); dispatchKey(btn.code, true); }}
            className="solis-glass py-1 px-3 text-[10px] font-semibold opacity-80 hover:opacity-100"
          >
            <span className="font-mono text-terracotta font-bold">[{btn.key}]</span> {btn.label}
          </button>
        ))}
        <div className="text-[10px] text-[#FAF3E3]/85 drop-shadow font-medium pr-1 mt-0.5">
          ← → Run • ↑ / Space Jump
        </div>
      </div>

      {/* Mobile Touch Controls */}
      <div className="flex md:hidden absolute inset-x-3 bottom-3 items-end justify-between pointer-events-none">
        <div className="flex gap-2 pointer-events-auto">
          <button type="button" onTouchStart={() => dispatchKey('ArrowLeft', true)} onTouchEnd={() => dispatchKey('ArrowLeft', false)} className="solis-glass w-12 h-12 justify-center text-base font-bold">◀</button>
          <button type="button" onTouchStart={() => dispatchKey('ArrowRight', true)} onTouchEnd={() => dispatchKey('ArrowRight', false)} className="solis-glass w-12 h-12 justify-center text-base font-bold">▶</button>
        </div>
        <div className="flex gap-1.5 pointer-events-auto">
          <button type="button" onTouchStart={() => dispatchKey('KeyW', true)} className="solis-glass px-3 h-11 text-[10px] font-bold">DASH</button>
          <button type="button" onTouchStart={() => dispatchKey('KeyS', true)} className="solis-glass px-3 h-11 text-[10px] font-bold">PULSE</button>
          <button type="button" onTouchStart={() => dispatchKey('Space', true)} className="solis-glass px-3.5 h-11 text-[10px] font-bold">JUMP</button>
          <button type="button" onTouchStart={() => dispatchKey('KeyA', true)} className="solis-pill px-4 h-11 text-[10px]">SLASH</button>
        </div>
      </div>
    </div>
  );
}
