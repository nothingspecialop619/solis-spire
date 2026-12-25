import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Play, Sparkles, Compass, Volume2, VolumeX, ExternalLink } from 'lucide-react';
import { SolisCanvas } from '../engine/SolisCanvas';
import { GoogleSaveButton } from '../components/GoogleSaveButton';
import { CHAPTERS, ALL_ECHOES, ALL_RELICS } from '../lib/worldData';
import { loadSave } from '../lib/storage';

const SISTER_GAMES = [
  { name: 'Vajra Blade', tag: 'Unlimited Sword RPG', url: 'https://vajra-blade.vercel.app/' },
  { name: 'Prism Breaker Pro', tag: '25-Level Brick Breaker', url: 'https://prism-breaker-pro.vercel.app/' },
  { name: 'Skyforge Dash', tag: 'Boss Sky Runner', url: 'https://skyforge-dash.vercel.app/' },
  { name: 'Asterion Zone', tag: '2D Battle Royale', url: 'https://asterion-zone.vercel.app/' },
  { name: 'Ember Realm', tag: 'Fantasy Story RPG', url: 'https://ember-realm.vercel.app/' },
  { name: 'Crown Merge Lab', tag: '2048 Puzzle Suite', url: 'https://crown-merge-lab.vercel.app/' },
  { name: 'Dhan Kuber Hub', tag: '9-Game Portal', url: 'https://dhan-kuber-rummy-live.vercel.app/games' },
];

export function HomePage() {
  const navigate = useNavigate();
  const save = useMemo(() => loadSave(), []);
  const [soundOn, setSoundOn] = useState(true);
  const startChapter = Math.min(CHAPTERS.length, save.lastChapter || 1);

  return (
    <div className="min-h-screen bg-parchment text-ink">
      {/* FULL-BLEED LIVING ANIMATED SUNLIT WORLD */}
      <section className="relative h-screen w-full overflow-hidden">
        <div className="absolute inset-0">
          <SolisCanvas mode="home" chapterId={1} soundOn={false} />
        </div>

        {/* Soft top atmospheric fade so floating controls stay effortlessly readable */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#FAF3E3]/55 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#FAF3E3]/85 via-[#FAF3E3]/25 to-transparent" />

        {/* Minimal Floating Corner Bar (zero SaaS navbar!) */}
        <header className="relative z-20 flex items-center justify-between px-4 sm:px-8 pt-5 gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="SOLIS" className="w-9 h-9 drop-shadow" />
            <span className="solis-serif text-xl font-bold tracking-[0.22em] text-ink">SOLIS</span>
          </Link>

          <div className="flex items-center gap-2">
            <GoogleSaveButton />
            <Link to="/journal" className="solis-glass py-1.5 px-3.5 text-xs">
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Journal</span>
            </Link>
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className="solis-glass p-2"
              aria-label="Toggle Sound"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-60" />}
            </button>
          </div>
        </header>

        {/* Center Floating Title directly over the painted sky */}
        <div className="relative z-10 h-[calc(100%-88px)] flex flex-col items-center justify-center text-center px-6 -mt-8">
          <div className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.34em] text-umber/90 mb-2">
            An Atmospheric Watercolor Pilgrimage
          </div>
          <h1 className="solis-serif text-7xl sm:text-8xl lg:text-[108px] font-bold tracking-[0.16em] text-ink leading-none drop-shadow-[0_4px_24px_rgba(255,245,214,0.85)]">
            SOLIS
          </h1>
          <p className="solis-serif italic text-lg sm:text-2xl text-umber mt-2 max-w-md drop-shadow-[0_2px_12px_rgba(255,245,214,0.9)]">
            The Sunlit Spire
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/play?ch=${startChapter}&sound=${soundOn ? 1 : 0}`)}
              className="solis-pill px-9 py-3.5 text-sm sm:text-base tracking-wide"
            >
              <Play className="w-4 h-4 fill-current" />
              {startChapter > 1 ? `Continue Chapter ${startChapter}` : 'Begin Pilgrimage'}
            </button>
            <Link to="/journal" className="solis-glass px-6 py-3.5 text-sm">
              <Compass className="w-4 h-4" /> Explore Chapters
            </Link>
          </div>

          <div className="mt-6 flex items-center gap-5 text-[11px] font-semibold tracking-wider text-umber/85 uppercase">
            <span>{save.echoesFound.length} / {ALL_ECHOES.length} Echoes</span>
            <span>•</span>
            <span>{save.relicsFound.length} / {ALL_RELICS.length} Relics</span>
            <span>•</span>
            <span>{CHAPTERS.length} Chapters • 12 Bosses</span>
          </div>
        </div>
      </section>

      {/* BELOW THE FOLD: Warm Literary Parchment Edition (rich SEO + AdSense context!) */}
      <main className="mx-auto max-w-5xl px-5 py-16 space-y-16">
        {/* Story Prologue */}
        <section className="text-center max-w-2xl mx-auto space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-terracotta">Prologue</div>
          <h2 className="solis-serif text-3xl sm:text-4xl font-bold text-ink">
            Seven winters since the Great Bell last rang.
          </h2>
          <p className="solis-serif text-lg sm:text-xl leading-relaxed text-umber">
            Climb twelve sunlit realms—from the petal-strewn terraces of dawn to the towering Solstice Zenith.
            Grapple across floating paper lanterns, push through cracked stone walls hiding forgotten Memory Echoes,
            and parry white-flashing ink spirits with your lantern staff to awaken the morning once more.
          </p>
        </section>

        {/* 12 Illustrated Watercolor Chapter Postcards */}
        <section className="space-y-6">
          <div className="flex items-end justify-between border-b border-umber/20 pb-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-terracotta">The Ascent</div>
              <h2 className="solis-serif text-3xl font-bold text-ink">Twelve Sunlit Chapters</h2>
            </div>
            <Link to="/journal" className="text-xs font-semibold text-terracotta hover:underline">
              Open Field Journal →
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CHAPTERS.map((ch) => {
              const unlocked = ch.id <= (save.chapterUnlocked || 1);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => navigate(`/play?ch=${unlocked ? ch.id : 1}`)}
                  className="text-left rounded-2xl overflow-hidden border border-umber/20 shadow-md hover:-translate-y-1 transition bg-cream flex flex-col"
                >
                  <div
                    className="h-28 relative p-3 flex flex-col justify-between"
                    style={{ background: `linear-gradient(165deg, ${ch.skyTop} 0%, ${ch.skyMid} 55%, ${ch.skyBot} 100%)` }}
                  >
                    <span className="self-start rounded-full bg-parchment/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">
                      Chapter {ch.id}
                    </span>
                    <div className="w-7 h-7 rounded-full self-end" style={{ background: ch.sunColor, boxShadow: `0 0 18px ${ch.sunColor}` }} />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <h3 className="solis-serif text-xl font-bold text-ink">{ch.title}</h3>
                      <p className="solis-serif italic text-xs text-umber mt-0.5">{ch.subtitle}</p>
                    </div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-terracotta">
                      {unlocked ? 'Step Inside →' : 'Begin from Dawn'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Tactile Craft Highlights */}
        <section className="grid md:grid-cols-3 gap-6">
          {[
            { icon: Sparkles, title: 'Lantern Grapple-Dash', text: 'Press [W] near any floating sky lantern to tether golden light across cliffs and reset your double jump mid-air.' },
            { icon: BookOpen, title: 'Secrets Behind Cracked Stone', text: 'Some mossy walls fade open when you step close—or cast Sun Pulse [S] to reveal hidden alcoves packed with poetic echoes.' },
            { icon: Compass, title: 'White-Flash Parry', text: 'Slash [A] right as an ink spirit’s spark flashes white to deflect it back in slow-motion hitstop and refill your light.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="solis-paper rounded-2xl p-6 space-y-2.5">
              <Icon className="w-5 h-5 text-terracotta" />
              <h3 className="solis-serif text-2xl font-bold text-ink">{title}</h3>
              <p className="text-sm text-umber leading-relaxed">{text}</p>
            </div>
          ))}
        </section>

        {/* Quiet Literary Footer + Sister Games */}
        <footer className="border-t border-umber/20 pt-10 space-y-6 text-xs text-umber">
          <div className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-ink">Explore Our Other Free Games</div>
            <div className="flex flex-wrap gap-2">
              {SISTER_GAMES.map((g) => (
                <a
                  key={g.url}
                  href={g.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="solis-glass py-1.5 px-3 text-[11px] font-medium"
                >
                  {g.name} <span className="opacity-60">• {g.tag}</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-umber/15 text-[11px] text-umber/80">
            <span>© {new Date().getFullYear()} SOLIS: The Sunlit Spire • 100% Free Original Game • Supported by Google AdSense</span>
            <div className="flex gap-4">
              <Link to="/journal" className="hover:text-terracotta">Field Journal</Link>
              <Link to="/privacy" className="hover:text-terracotta">Privacy</Link>
              <Link to="/terms" className="hover:text-terracotta">Terms</Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
