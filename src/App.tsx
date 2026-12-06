import React, { useEffect, useState } from 'react';
import { BarChart3, KeyRound, Link2, LogOut, Smartphone, Tv } from 'lucide-react';
import { api, getToken, setToken } from './lib/api';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { PinsView } from './components/PinsView';
import { DevicesHealthView } from './components/DevicesHealthView';
import { PlaylistsAuditView } from './components/PlaylistsAuditView';

type Tab = 'dashboard' | 'pins' | 'devices' | 'playlists';

const NAV_ITEMS: { id: Tab; label: string; shortLabel: string; icon: typeof BarChart3 }[] = [
  { id: 'dashboard', label: 'Métricas', shortLabel: 'Métricas', icon: BarChart3 },
  { id: 'pins', label: 'PINs', shortLabel: 'PINs', icon: KeyRound },
  { id: 'devices', label: 'Dispositivos & Saúde', shortLabel: 'Aparelhos', icon: Smartphone },
  { id: 'playlists', label: 'Fontes Cifradas', shortLabel: 'Fontes', icon: Link2 },
];

export function App() {
  const [user, setUser] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>('dashboard');

  useEffect(() => {
    const syncHash = () => {
      const h = window.location.hash.replace(/^#\/?/, '') as Tab;
      if (['dashboard', 'pins', 'devices', 'playlists'].includes(h)) setTab(h);
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  useEffect(() => {
    const t = getToken();
    if (!t) {
      setChecking(false);
      return;
    }
    api
      .me()
      .then((res) => setUser(res.username))
      .catch(() => setToken(null))
      .finally(() => setChecking(false));
  }, []);

  const selectTab = (next: Tab) => {
    setTab(next);
    window.location.hash = `#/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070A10] text-slate-400 text-sm">
        Verificando sessão...
      </div>
    );
  }

  if (!user) {
    return <LoginView onSuccess={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex flex-col">
      <header className="border-b border-white/10 bg-[#0D1320]/95 backdrop-blur-md sticky top-0 z-30 safe-top">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 shrink-0 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Tv className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-black tracking-wider text-white text-sm sm:text-base">BARUKTV</span>
                <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-400 text-[#070A10]">
                  ADMIN
                </span>
              </div>
              <div className="text-[11px] text-slate-400 hidden sm:block truncate">
                Painel de Licenciamento & Telemetria
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                    active ? 'bg-amber-400 text-[#070A10]' : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-xs text-slate-400 hidden lg:inline">
              Logado como <strong className="text-white">{user}</strong>
            </span>
            <button
              onClick={() => {
                setToken(null);
                setUser(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#070A10] px-3 py-2 min-h-[38px] text-xs font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 pb-24 md:pb-8 flex-1 min-w-0">
        {tab === 'dashboard' && <DashboardView />}
        {tab === 'pins' && <PinsView />}
        {tab === 'devices' && <DevicesHealthView />}
        {tab === 'playlists' && <PlaylistsAuditView />}
      </main>

      {/* Bottom Tab Bar fixa para iOS Safari / Mobile */}
      <nav
        aria-label="Navegação móvel"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#0D1320]/95 backdrop-blur-md safe-bottom"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition cursor-pointer ${
                  active ? 'text-amber-400' : 'text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
