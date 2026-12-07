import React, { useEffect, useState } from 'react';
import { Activity, BarChart3, KeyRound, Link2, Lock, LogOut, Smartphone, Tv, Users } from 'lucide-react';
import { api, AuthUser, getToken, setToken } from './lib/api';
import { LoginView } from './components/LoginView';
import { ChangePasswordView } from './components/ChangePasswordView';
import { DashboardView } from './components/DashboardView';
import { PinsView } from './components/PinsView';
import { ResellersView } from './components/ResellersView';
import { DevicesView } from './components/DevicesView';
import { HealthLogsView } from './components/HealthLogsView';
import { PlaylistsAuditView } from './components/PlaylistsAuditView';

type Tab = 'dashboard' | 'pins' | 'resellers' | 'devices' | 'health' | 'playlists';

const ADMIN_NAV_ITEMS: { id: Tab; label: string; shortLabel: string; icon: typeof BarChart3 }[] = [
  { id: 'dashboard', label: 'Métricas', shortLabel: 'Métricas', icon: BarChart3 },
  { id: 'pins', label: 'PINs', shortLabel: 'PINs', icon: KeyRound },
  { id: 'resellers', label: 'Revendedores', shortLabel: 'Revend.', icon: Users },
  { id: 'devices', label: 'Base Instalada', shortLabel: 'Base', icon: Smartphone },
  { id: 'health', label: 'Saúde & Logs', shortLabel: 'Saúde', icon: Activity },
  { id: 'playlists', label: 'Fontes Cifradas', shortLabel: 'Fontes', icon: Link2 },
];

export function App() {
  const [session, setSession] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [pinsResellerFilter, setPinsResellerFilter] = useState('all');
  const [pwModalOpen, setPwModalOpen] = useState(false);

  useEffect(() => {
    const syncHash = () => {
      const h = window.location.hash.replace(/^#\/?/, '') as Tab;
      if (['dashboard', 'pins', 'resellers', 'devices', 'health', 'playlists'].includes(h)) {
        setTab(h);
      }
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
      .then((res) => setSession(res))
      .catch(() => setToken(null))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (session?.role === 'reseller') {
      if (tab !== 'pins') setTab('pins');
      if (window.location.hash !== '#/pins') window.location.hash = '#/pins';
    }
  }, [session, tab]);

  const selectTab = (next: Tab) => {
    if (session?.role === 'reseller') return;
    setTab(next);
    window.location.hash = `#/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const logout = () => {
    setToken(null);
    setSession(null);
    setPwModalOpen(false);
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070A10] text-slate-400 text-sm">
        Verificando sessão...
      </div>
    );
  }

  if (!session) {
    return <LoginView onSuccess={(user) => setSession(user)} />;
  }

  if (session.must_change_password) {
    return (
      <ChangePasswordView
        username={session.username}
        mandatory
        onLogout={logout}
        onSuccess={() => setSession({ ...session, must_change_password: false })}
      />
    );
  }

  const isReseller = session.role === 'reseller';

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
                {isReseller && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-bold uppercase">
                    Revendedor
                  </span>
                )}
              </div>
            </div>
          </div>

          {!isReseller && (
            <nav className="hidden md:flex items-center gap-1">
              {ADMIN_NAV_ITEMS.map((item) => {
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
          )}

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-400 hidden lg:inline">
              Logado como <strong className="text-white">{session.name || session.username}</strong>
            </span>
            {isReseller && (
              <button
                onClick={() => setPwModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#070A10] px-3 py-2 min-h-[38px] text-xs font-medium text-slate-300 hover:border-amber-400/50 hover:text-amber-300 cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Senha</span>
              </button>
            )}
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#070A10] px-3 py-2 min-h-[38px] text-xs font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className={`max-w-7xl w-full mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 ${isReseller ? 'pb-8' : 'pb-24 md:pb-8'} flex-1 min-w-0`}>
        {isReseller ? (
          <PinsView role="reseller" allowedPlans={session.allowed_plans} />
        ) : (
          <>
            {tab === 'dashboard' && <DashboardView />}
            {tab === 'pins' && (
              <PinsView
                role="admin"
                resellerFilter={pinsResellerFilter}
                onResellerFilterChange={(val) => setPinsResellerFilter(val)}
              />
            )}
            {tab === 'resellers' && (
              <ResellersView
                onViewPins={(resellerId) => {
                  setPinsResellerFilter(String(resellerId));
                  selectTab('pins');
                }}
              />
            )}
            {tab === 'devices' && <DevicesView />}
            {tab === 'health' && <HealthLogsView />}
            {tab === 'playlists' && <PlaylistsAuditView />}
          </>
        )}
      </main>

      {/* Bottom Tab Bar fixa para iOS Safari / Mobile (apenas Admin) */}
      {!isReseller && (
        <nav
          aria-label="Navegação móvel"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#0D1320]/95 backdrop-blur-md safe-bottom"
        >
          <div className="grid grid-cols-6 h-16">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition cursor-pointer ${
                    active ? 'text-amber-400' : 'text-slate-400'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="truncate max-w-full px-0.5">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {pwModalOpen && (
        <ChangePasswordView
          username={session.username}
          mandatory={false}
          onCancel={() => setPwModalOpen(false)}
          onSuccess={() => setPwModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
