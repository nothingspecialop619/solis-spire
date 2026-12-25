import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Play, Sparkles, Bell, Shield, BookOpen, ExternalLink } from 'lucide-react';
import { CHAPTERS, ALL_ECHOES, ALL_RELICS, TOTAL_BELLS } from '../lib/worldData';
import { loadSave } from '../lib/storage';
import { GoogleSaveButton } from '../components/GoogleSaveButton';

const SISTER_GAMES = [
  { name: 'Vajra Blade', url: 'https://vajra-blade.vercel.app/' },
  { name: 'Prism Breaker Pro', url: 'https://prism-breaker-pro.vercel.app/' },
  { name: 'Skyforge Dash', url: 'https://skyforge-dash.vercel.app/' },
  { name: 'Asterion Zone', url: 'https://asterion-zone.vercel.app/' },
  { name: 'Ember Realm', url: 'https://ember-realm.vercel.app/' },
  { name: 'Crown Merge Lab', url: 'https://crown-merge-lab.vercel.app/' },
  { name: 'Dhan Kuber Hub', url: 'https://dhan-kuber-rummy-live.vercel.app/games' },
];

export function JournalPage() {
  const save = useMemo(() => loadSave(), []);

  return (
    <div className="min-h-screen bg-parchment text-ink">
      <header className="border-b border-umber/20 bg-cream/70 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto max-w-5xl px-4 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="solis-glass py-1.5 px-3 text-xs">
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Vista
          </Link>
          <div className="flex items-center gap-2">
            <GoogleSaveButton />
            <Link to={`/play?ch=${save.lastChapter || 1}`} className="solis-pill py-1.5 px-4 text-xs">
              <Play className="w-3.5 h-3.5 fill-current" /> Play
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-12 space-y-12">
        {/* Title */}
        <div className="text-center space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-terracotta">Traveler’s Field Journal</div>
          <h1 className="solis-serif text-4xl sm:text-5xl font-bold text-ink">Chronicles of the Sunlit Spire</h1>
          <p className="solis-serif italic text-lg text-umber">
            Every echo remembered, every lantern lit, every secret carved beneath the moss.
          </p>
        </div>

        {/* Progress Ledger */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="solis-paper rounded-2xl p-5">
            <Sparkles className="w-5 h-5 text-terracotta mx-auto mb-1" />
            <div className="solis-serif text-3xl font-bold text-ink">{save.echoesFound.length}/{ALL_ECHOES.length}</div>
            <div className="text-[11px] uppercase tracking-wider text-umber">Memory Echoes</div>
          </div>
          <div className="solis-paper rounded-2xl p-5">
            <BookOpen className="w-5 h-5 text-sunlit mx-auto mb-1" />
            <div className="solis-serif text-3xl font-bold text-ink">{save.relicsFound.length}/{ALL_RELICS.length}</div>
            <div className="text-[11px] uppercase tracking-wider text-umber">Sun Relics</div>
          </div>
          <div className="solis-paper rounded-2xl p-5">
            <Bell className="w-5 h-5 text-sage mx-auto mb-1" />
            <div className="solis-serif text-3xl font-bold text-ink">{save.bellsRung.length}/{TOTAL_BELLS}</div>
            <div className="text-[11px] uppercase tracking-wider text-umber">Bells Awakened</div>
          </div>
          <div className="solis-paper rounded-2xl p-5">
            <Shield className="w-5 h-5 text-dusk mx-auto mb-1" />
            <div className="solis-serif text-3xl font-bold text-ink">{save.parries || 0}</div>
            <div className="text-[11px] uppercase tracking-wider text-umber">Sparks Parried</div>
          </div>
        </div>

        {/* Chapter Select (12 Chapters!) */}
        <section className="space-y-4">
          <h2 className="solis-serif text-3xl font-bold text-ink border-b border-umber/20 pb-2">12-Chapter Spire Atlas</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CHAPTERS.map((ch) => (
              <Link
                key={ch.id}
                to={`/play?ch=${ch.id}`}
                className="solis-paper rounded-2xl p-4 flex items-center justify-between gap-3 hover:-translate-y-0.5 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl shrink-0" style={{ background: `linear-gradient(150deg, ${ch.skyTop}, ${ch.skyBot})` }} />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-terracotta">Chapter {ch.id}</div>
                    <div className="solis-serif text-xl font-bold text-ink truncate">{ch.title}</div>
                    <div className="solis-serif italic text-[11px] text-umber truncate">{ch.boss?.name || ch.subtitle}</div>
                  </div>
                </div>
                <Play className="w-4 h-4 text-terracotta shrink-0" />
              </Link>
            ))}
          </div>
        </section>

        {/* Controls Guide */}
        <section className="solis-paper rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="solis-serif text-2xl font-bold text-ink">How to Walk the Sky</h2>
          <div className="grid sm:grid-cols-2 gap-4 text-sm text-umber">
            <ul className="space-y-1.5">
              <li><strong className="text-ink">← / → Arrows</strong> — Run through swaying grass</li>
              <li><strong className="text-ink">↑ / Space</strong> — Jump, Double Jump &amp; Wall-Jump off stone pillars</li>
              <li><strong className="text-ink">[A] or Click</strong> — 3-Hit Staff Combo &amp; White-Flash Parry</li>
            </ul>
            <ul className="space-y-1.5">
              <li><strong className="text-ink">[W] or ↓ / Shift</strong> — Grapple-Dash to nearest floating sky lantern</li>
              <li><strong className="text-ink">[S]</strong> — Sun Pulse (reveals hidden alcove walls &amp; stuns spirits)</li>
              <li><strong className="text-ink">[D] / [H]</strong> — Mend HP with Light • <strong className="text-ink">[F]</strong> Fullscreen</li>
            </ul>
          </div>
        </section>

        {/* Memory Echoes Log */}
        <section className="space-y-4">
          <h2 className="solis-serif text-3xl font-bold text-ink border-b border-umber/20 pb-2">Collected Memory Echoes</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {ALL_ECHOES.map((e) => {
              const found = save.echoesFound.includes(e.id);
              return (
                <div key={e.id} className={`rounded-2xl border p-4 ${found ? 'solis-paper' : 'border-umber/15 bg-cream/40 opacity-65'}`}>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-terracotta mb-1">{e.chapter}</div>
                  <p className="solis-serif italic text-base text-ink">
                    {found ? e.text : '“Still hidden beneath moss and wind—listen closely.”'}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Sister Games */}
        <footer className="border-t border-umber/20 pt-8 space-y-4 text-xs text-umber">
          <div className="font-bold uppercase tracking-wider text-ink">Sister Free Games</div>
          <div className="flex flex-wrap gap-2">
            {SISTER_GAMES.map((g) => (
              <a key={g.url} href={g.url} target="_blank" rel="noopener noreferrer" className="solis-glass py-1.5 px-3 text-[11px]">
                {g.name} <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
            ))}
          </div>
        </footer>
      </main>
    </div>
  );
}
