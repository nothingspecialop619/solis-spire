import React from 'react';
import { Link } from 'react-router-dom';

export function LegalPage({ type }) {
  const isPrivacy = type === 'privacy';
  return (
    <div className="min-h-screen bg-parchment text-ink px-5 py-14">
      <div className="mx-auto max-w-2xl solis-paper rounded-3xl p-8 space-y-5">
        <h1 className="solis-serif text-4xl font-bold text-ink">
          {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
        </h1>
        <p className="text-xs text-umber">Last updated: {new Date().toISOString().slice(0, 10)}</p>
        {isPrivacy ? (
          <div className="space-y-4 text-sm text-umber leading-relaxed">
            <p><strong>SOLIS: The Sunlit Spire</strong> is free to play with no required signup or payment details.</p>
            <p><strong>Local &amp; Optional Cloud Saves:</strong> Your chapters, echoes, relics, and bells are stored in your browser’s local storage. If you choose <em>Save with Google</em>, progress is synced securely via Supabase Row-Level Security so you can continue on another device.</p>
            <p><strong>Google AdSense:</strong> This website displays advertisements served by Google AdSense. Google and its partners may use cookies to serve ads based on prior visits. Manage personalization at{' '}
              <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer" className="text-terracotta underline">Google Ad Settings</a>.
            </p>
          </div>
        ) : (
          <div className="space-y-4 text-sm text-umber leading-relaxed">
            <p>By exploring <strong>SOLIS: The Sunlit Spire</strong>, you agree to play for personal, non-commercial enjoyment.</p>
            <p>All Memory Echoes, Sun Relics, and chapter unlocks are virtual game items with no cash value. There are no real-money stores or payouts on this site.</p>
          </div>
        )}
        <div className="pt-4 border-t border-umber/20">
          <Link to="/" className="solis-glass text-xs">← Return to SOLIS</Link>
        </div>
      </div>
    </div>
  );
}
