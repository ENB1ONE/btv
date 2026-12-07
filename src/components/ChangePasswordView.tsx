import React, { useState } from 'react';
import { KeyRound, LogOut, ShieldAlert, X } from 'lucide-react';
import { api, ApiError } from '../lib/api';

interface ChangePasswordViewProps {
  username: string;
  mandatory?: boolean;
  onSuccess: () => void;
  onCancel?: () => void;
  onLogout?: () => void;
}

export const ChangePasswordView: React.FC<ChangePasswordViewProps> = ({
  username,
  mandatory = false,
  onSuccess,
  onCancel,
  onLogout,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.trim().length < 8) {
      setError('A nova senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('A confirmação de senha não confere.');
      return;
    }
    setSaving(true);
    try {
      await api.changePassword(currentPassword, newPassword.trim());
      onSuccess();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao atualizar a senha.');
    } finally {
      setSaving(false);
    }
  };

  const card = (
    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0D1320] p-6 sm:p-7 shadow-2xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
            {mandatory ? <ShieldAlert className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
          </div>
          <div>
            <h2 className="text-base font-bold text-white">
              {mandatory ? 'Troca Obrigatória de Senha' : 'Alterar Senha'}
            </h2>
            <p className="text-xs text-slate-400">
              {mandatory
                ? `Primeiro acesso de ${username}. Crie uma nova senha pessoal para continuar.`
                : `Atualizar senha do usuário ${username}.`}
            </p>
          </div>
        </div>
        {!mandatory && onCancel && (
          <button type="button" onClick={onCancel} className="p-1.5 text-slate-400 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
            Senha Atual
          </label>
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
            Nova Senha (mín. 8 caracteres)
          </label>
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            minLength={8}
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
            Confirmar Nova Senha
          </label>
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            minLength={8}
            required
          />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="flex gap-2.5 pt-1">
          {mandatory && onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] px-4 rounded-xl border border-white/10 bg-[#070A10] text-xs font-semibold text-slate-300 hover:border-rose-400/50 hover:text-rose-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Sair
            </button>
          )}
          {!mandatory && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="flex-1 min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#070A10] text-sm font-bold cursor-pointer"
          >
            {saving ? 'Salvando...' : 'Definir Nova Senha'}
          </button>
        </div>
      </form>
    </div>
  );

  if (mandatory) {
    return <div className="min-h-screen flex items-center justify-center bg-[#070A10] px-4 py-8">{card}</div>;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      {card}
    </div>
  );
};
