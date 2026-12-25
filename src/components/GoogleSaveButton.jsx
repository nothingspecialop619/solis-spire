import React, { useEffect, useState } from 'react';
import { Cloud, LogOut } from 'lucide-react';
import { initCloudSave, subscribeAuth, signInWithGoogle, signOutGoogle } from '../lib/cloudSave';

export function GoogleSaveButton() {
  const [state, setState] = useState({ user: null, status: 'idle' });
  useEffect(() => { initCloudSave(); return subscribeAuth(setState); }, []);

  if (state.user) {
    const meta = state.user.user_metadata || {};
    const name = (meta.full_name || meta.name || state.user.email || 'Traveler').split(' ')[0].slice(0, 12);
    const avatar = meta.avatar_url || meta.picture;
    return (
      <div className="solis-glass pl-1.5 pr-2.5 py-1 text-[11px] font-semibold">
        {avatar ? (
          <img src={avatar} alt={name} className="w-5 h-5 rounded-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <span className="w-5 h-5 rounded-full bg-terracotta text-parchment flex items-center justify-center text-[10px]">{name[0]?.toUpperCase() || 'T'}</span>
        )}
        <span className="hidden sm:inline">{name}</span>
        <Cloud className={`w-3.5 h-3.5 ${state.status === 'syncing' ? 'animate-pulse text-sunlit' : 'text-sage'}`} />
        <button type="button" onClick={signOutGoogle} className="text-umber hover:text-terracotta" title="Sign out" aria-label="Sign out">
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button type="button" onClick={signInWithGoogle} className="solis-glass py-1.5 px-3 text-[11px]" title="Sign in with Google to save your echoes & progress">
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.49 12.27c0-.85-.07-1.68-.21-2.47H12v4.67h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.82z"/>
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24z"/>
        <path fill="#FBBC05" d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.28a12 12 0 0 0 0 10.8l4-3.11z"/>
        <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.6l4 3.11c.95-2.84 3.6-4.95 6.72-4.95z"/>
      </svg>
      <span className="hidden sm:inline">Save with Google</span>
    </button>
  );
}
