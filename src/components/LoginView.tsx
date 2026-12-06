import React, { useState } from 'react';
import { Lock, ShieldCheck, Tv } from 'lucide-react';
import { api, ApiError } from '../lib/api';

interface LoginViewProps {
  onSuccess: (username: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onSuccess }) => {
  const [username, setUsername] = useState('enb1onebtv');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(username.trim(), password);
      onSuccess(res.username);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#070A10] px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0D1320]/95 p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-11 w-11 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
            <Tv className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black tracking-wider text-white text-lg">BARUKTV</span>
              <span className="text-[11px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-400 text-[#070A10]">
                ADMIN
              </span>
            </div>
            <p className="text-xs text-slate-400">Licenciamento por PIN & Telemetria</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1.5">
              Usuário
            </label>
            <input
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
              placeholder="enb1onebtv"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1.5">
              Senha
            </label>
            <div className="relative">
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none pr-10"
                placeholder="Digite sua senha de administrador"
                required
              />
              <Lock className="h-4 w-4 text-slate-500 absolute right-3.5 top-3" />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#070A10] font-bold py-2.5 text-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            {loading ? 'Validando...' : 'Entrar no Painel'}
          </button>
        </form>

        <p className="mt-6 text-[11px] text-slate-500 text-center">
          Autenticação exclusiva via backend TLS. Nenhuma credencial armazenada neste site estático.
        </p>
      </div>
    </div>
  );
};
