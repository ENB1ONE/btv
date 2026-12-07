import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Unlock,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { api, ApiError, copyToClipboard, PLAN_CATALOG, ResellerItem, ResellersResponse } from '../lib/api';

const DEFAULT_PLANS = ['trial_24h', '30', '90', '180', '365'];

function togglePlanInList(list: string[], code: string): string[] {
  const next = list.includes(code) ? list.filter((c) => c !== code) : [...list, code];
  return PLAN_CATALOG.map((p) => p.code).filter((c) => next.includes(c));
}

function planLabelShort(code: string): string {
  return PLAN_CATALOG.find((p) => p.code === code)?.shortLabel || code;
}

interface ResellersViewProps {
  onViewPins: (resellerId: number) => void;
}

export const ResellersView: React.FC<ResellersViewProps> = ({ onViewPins }) => {
  const [data, setData] = useState<ResellersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Modal Criar Revendedor
  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState('');
  const [newName, setNewName] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newPlans, setNewPlans] = useState<string[]>(DEFAULT_PLANS);
  const [createdBanner, setCreatedBanner] = useState<{ username: string; name: string } | null>(null);

  // Modal Editar Revendedor
  const [editItem, setEditItem] = useState<ResellerItem | null>(null);
  const [editUser, setEditUser] = useState('');
  const [editName, setEditName] = useState('');
  const [editContact, setEditContact] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editPlans, setEditPlans] = useState<string[]>(DEFAULT_PLANS);
  const [editActive, setEditActive] = useState(true);

  // Modal Resetar Senha & Excluir
  const [resetItem, setResetItem] = useState<ResellerItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<ResellerItem | null>(null);
  const [deleteRevokePins, setDeleteRevokePins] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setData(await api.listResellers());
    } catch (e: any) {
      setFeedback({ type: 'err', msg: e?.message || 'Erro ao carregar revendedores.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCopy = async (key: string, txt: string) => {
    if (await copyToClipboard(txt)) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPlans.length === 0) {
      setFeedback({ type: 'err', msg: 'Selecione pelo menos um plano permitido para o revendedor.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const created = await api.createReseller({
        username: newUser.trim(),
        name: newName.trim(),
        contact: newContact.trim(),
        notes: newNotes.trim(),
        allowed_plans: newPlans,
      });
      setCreatedBanner({ username: created.username, name: created.name });
      setCreateOpen(false);
      setNewUser('');
      setNewName('');
      setNewContact('');
      setNewNotes('');
      setNewPlans(DEFAULT_PLANS);
      await load();
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof ApiError ? err.message : 'Erro ao criar revendedor.' });
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (r: ResellerItem) => {
    setEditItem(r);
    setEditUser(r.username);
    setEditName(r.name);
    setEditContact(r.contact || '');
    setEditNotes(r.notes || '');
    setEditPlans(r.allowed_plans && r.allowed_plans.length > 0 ? r.allowed_plans : DEFAULT_PLANS);
    setEditActive(r.is_active);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    if (editPlans.length === 0) {
      setFeedback({ type: 'err', msg: 'Selecione pelo menos um plano permitido.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await api.updateReseller(editItem.id, {
        username: editUser.trim(),
        name: editName.trim(),
        contact: editContact.trim(),
        notes: editNotes.trim(),
        allowed_plans: editPlans,
        is_active: editActive,
      });
      setEditItem(null);
      setFeedback({ type: 'ok', msg: `Dados de @${editUser.trim()} atualizados.` });
      await load();
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof ApiError ? err.message : 'Erro ao atualizar revendedor.' });
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetItem) return;
    setBusy(true);
    setFeedback(null);
    try {
      await api.resetResellerPassword(resetItem.id);
      const uname = resetItem.username;
      setResetItem(null);
      setFeedback({
        type: 'ok',
        msg: `Senha de @${uname} resetada para o padrão (btv@2024#%). O próximo acesso exigirá nova senha.`,
      });
      await load();
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof ApiError ? err.message : 'Erro ao resetar senha.' });
    } finally {
      setBusy(false);
    }
  };

  const handleUnlock = async (r: ResellerItem) => {
    setBusy(true);
    setFeedback(null);
    try {
      await api.unlockReseller(r.id);
      setFeedback({
        type: 'ok',
        msg: `Acesso de @${r.username} desbloqueado! O contador de tentativas foi zerado.`,
      });
      await load();
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof ApiError ? err.message : 'Erro ao desbloquear revendedor.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setBusy(true);
    setFeedback(null);
    try {
      await api.deleteReseller(deleteItem.id, deleteRevokePins);
      const uname = deleteItem.username;
      setDeleteItem(null);
      setDeleteRevokePins(false);
      setFeedback({
        type: 'ok',
        msg: `Revendedor @${uname} excluído${deleteRevokePins ? ' e seus PINs vinculados foram revogados' : ''}.`,
      });
      await load();
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof ApiError ? err.message : 'Erro ao excluir revendedor.' });
    } finally {
      setBusy(false);
    }
  };

  const summary = data?.summary;
  const items = data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white">Revendedores & Métricas</h1>
          <p className="text-xs text-slate-400">
            Crie contas de revendedores (planos Mensal, Trimestral, Semestral e Anual) e acompanhe a produção individual.
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => void load()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#0D1320] px-3.5 py-2 min-h-[40px] text-xs font-medium text-slate-200 hover:border-amber-400/50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            Atualizar
          </button>
          <button
            onClick={() => {
              setFeedback(null);
              setCreateOpen(true);
            }}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 min-h-[40px] text-xs font-bold text-[#070A10] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Novo Revendedor
          </button>
        </div>
      </div>

      {/* KPIs Consolidados */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Revendedores</span>
              <Users className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-1.5 text-2xl sm:text-3xl font-black text-white">{summary.total_resellers}</div>
            <div className="mt-1 text-[11px] text-emerald-400 font-semibold">{summary.active_resellers} ativos</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>PINs Criados</span>
              <KeyRound className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-1.5 text-2xl sm:text-3xl font-black text-white">{summary.total_pins_resellers}</div>
            <div className="mt-1 text-[11px] text-slate-400">{summary.available_pins_resellers} disponíveis</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>PINs Ativos</span>
              <UserCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-1.5 text-2xl sm:text-3xl font-black text-white">{summary.active_pins_resellers}</div>
            <div className="mt-1 text-[11px] text-slate-400">Vinculados em hardware</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Últimos 30 dias</span>
              <TrendingUp className="h-4 w-4 text-purple-400" />
            </div>
            <div className="mt-1.5 text-2xl sm:text-3xl font-black text-white">{summary.created_30d_resellers}</div>
            <div className="mt-1 text-[11px] text-slate-400">Novos logins emitidos</div>
          </div>
        </div>
      )}

      {createdBanner && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-emerald-200 space-y-1">
            <div className="font-bold text-emerald-300">
              Revendedor {createdBanner.name} (@{createdBanner.username}) criado!
            </div>
            <div>
              Senha padrão: <code className="font-mono bg-[#070A10] px-2 py-0.5 rounded text-amber-300">btv@2024#%</code> (troca obrigatória no primeiro acesso).
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                void handleCopy(
                  'created-cred',
                  `Painel BarukTV: https://enb1one.github.io/btv/\nUsuário: ${createdBanner.username}\nSenha padrão: btv@2024#%`,
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 px-3 py-2 text-xs font-semibold text-emerald-200 hover:text-white cursor-pointer"
            >
              {copiedKey === 'created-cred' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === 'created-cred' ? 'Copiado!' : 'Copiar Acesso'}
            </button>
            <button
              type="button"
              onClick={() => setCreatedBanner(null)}
              className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Cards Mobile */}
      <div className="md:hidden space-y-3">
        {loading && <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-6 text-center text-xs text-slate-400">Carregando...</div>}
        {!loading && items.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-6 text-center text-xs text-slate-400">
            Nenhum revendedor cadastrado ainda.
          </div>
        )}
        {items.map((r) => (
          <div key={r.id} className="rounded-2xl border border-white/10 bg-[#0D1320] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-white text-sm truncate">{r.name}</div>
                <div className="text-xs font-mono text-amber-300">@{r.username}</div>
                {r.contact && <div className="text-[11px] text-slate-400 mt-0.5">{r.contact}</div>}
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                    r.is_active
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {r.is_active ? 'Ativo' : 'Bloqueado'}
                </span>
                {r.is_locked && (
                  <span className="px-2 py-0.5 rounded-full border border-rose-500/40 bg-rose-500/15 text-rose-300 text-[10px] font-bold inline-flex items-center gap-1">
                    <ShieldAlert className="h-3 w-3" /> Senha bloqueada ({r.failed_login_attempts}x)
                  </span>
                )}
                {!r.is_locked && r.failed_login_attempts > 0 && (
                  <span className="px-2 py-0.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-300 text-[10px]">
                    {r.failed_login_attempts}/5 tentativas erradas
                  </span>
                )}
                {r.must_change_password && (
                  <span className="px-2 py-0.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-300 text-[10px]">
                    1º acesso pendente
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center rounded-xl bg-[#070A10]/70 p-2.5 border border-white/5">
              <div>
                <div className="text-[10px] text-slate-400">Criados</div>
                <div className="text-sm font-black text-white">{r.metrics.total_pins}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Ativos</div>
                <div className="text-sm font-black text-emerald-400">{r.metrics.active_pins}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Disp.</div>
                <div className="text-sm font-black text-sky-400">{r.metrics.available_pins}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Conv.</div>
                <div className="text-sm font-black text-amber-300">{r.metrics.conversion_pct}%</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[10px]">
              <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300">24h: {r.metrics.plans.teste_24h || 0}</span>
              <span className="px-2 py-0.5 rounded bg-white/5 text-slate-300">Mensal: {r.metrics.plans.mensal}</span>
              <span className="px-2 py-0.5 rounded bg-white/5 text-slate-300">Trimestral: {r.metrics.plans.trimestral}</span>
              <span className="px-2 py-0.5 rounded bg-white/5 text-slate-300">Semestral: {r.metrics.plans.semestral}</span>
              <span className="px-2 py-0.5 rounded bg-white/5 text-slate-300">Anual: {r.metrics.plans.anual}</span>
              <span className="px-2 py-0.5 rounded bg-white/5 text-slate-300">Vit: {r.metrics.plans.vitalicio || 0}</span>
            </div>
            <div className="text-[10px] text-slate-400">
              Liberados: {(r.allowed_plans || []).map(planLabelShort).join(' · ')}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onViewPins(r.id)}
                className="flex-1 min-w-[85px] min-h-[38px] rounded-xl border border-amber-400/30 bg-amber-400/10 text-xs font-semibold text-amber-300 cursor-pointer"
              >
                Ver PINs
              </button>
              {(r.is_locked || r.failed_login_attempts > 0) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleUnlock(r)}
                  className="flex-1 min-w-[100px] min-h-[38px] rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-xs font-semibold text-emerald-300 inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Unlock className="h-3.5 w-3.5" /> Desbloquear
                </button>
              )}
              <button
                type="button"
                onClick={() => openEdit(r)}
                className="flex-1 min-w-[85px] min-h-[38px] rounded-xl border border-white/10 bg-[#070A10] text-xs font-semibold text-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" /> Editar
              </button>
              <button
                type="button"
                onClick={() => setResetItem(r)}
                className="flex-1 min-w-[85px] min-h-[38px] rounded-xl border border-sky-500/30 bg-sky-500/10 text-xs font-semibold text-sky-300 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Senha
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteRevokePins(false);
                  setDeleteItem(r);
                }}
                className="min-w-[44px] min-h-[38px] px-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs font-semibold text-rose-300 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Excluir
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Tabela Desktop */}
      <div className="hidden md:block rounded-2xl border border-white/10 bg-[#0D1320] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070A10]/60 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Revendedor</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Logins / PINs Criados</th>
                <th className="px-4 py-3">Planos (24h / M / T / S / A / Vit)</th>
                <th className="px-4 py-3">Último Acesso</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    Carregando revendedores...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    Nenhum revendedor cadastrado ainda.
                  </td>
                </tr>
              )}
              {items.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-bold text-white">{r.name}</div>
                    <div className="font-mono text-[11px] text-amber-300">@{r.username}</div>
                    {r.contact && <div className="text-[11px] text-slate-400">{r.contact}</div>}
                    {r.notes && <div className="text-[10px] text-slate-500 max-w-xs truncate">{r.notes}</div>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap space-y-1">
                    <div>
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                          r.is_active
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                            : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                        }`}
                      >
                        {r.is_active ? 'Ativo' : 'Bloqueado'}
                      </span>
                    </div>
                    {r.is_locked && (
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-rose-500/40 bg-rose-500/15 text-rose-300 text-[10px] font-bold">
                        <ShieldAlert className="h-3 w-3" />
                        Senha bloqueada ({r.failed_login_attempts}x{r.locked_until ? ` até ${new Date(r.locked_until).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : ''})
                      </div>
                    )}
                    {!r.is_locked && r.failed_login_attempts > 0 && (
                      <div className="text-[10px] text-amber-300">{r.failed_login_attempts}/5 tentativas incorretas</div>
                    )}
                    {r.must_change_password && (
                      <div className="text-[10px] text-amber-300">1º acesso (troca pendente)</div>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-bold text-white text-sm">
                      {r.metrics.total_pins} total{' '}
                      <span className="text-xs font-semibold text-amber-300">({r.metrics.conversion_pct}% conv.)</span>
                    </div>
                    <div className="text-[11px] text-slate-400 space-x-2">
                      <span className="text-emerald-400">{r.metrics.active_pins} ativos</span>
                      <span>·</span>
                      <span className="text-sky-400">{r.metrics.available_pins} disp.</span>
                      <span>·</span>
                      <span>{r.metrics.expired_pins} exp.</span>
                      <span>·</span>
                      <span className="text-rose-400">{r.metrics.revoked_pins} rev.</span>
                    </div>
                    <div className="text-[10px] text-slate-500">
                      7d: {r.metrics.created_7d} criados · 30d: {r.metrics.created_30d} criados
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300">24h: {r.metrics.plans.teste_24h || 0}</span>
                      <span className="px-2 py-0.5 rounded bg-white/5 text-slate-200">M: {r.metrics.plans.mensal}</span>
                      <span className="px-2 py-0.5 rounded bg-white/5 text-slate-200">T: {r.metrics.plans.trimestral}</span>
                      <span className="px-2 py-0.5 rounded bg-white/5 text-slate-200">S: {r.metrics.plans.semestral}</span>
                      <span className="px-2 py-0.5 rounded bg-white/5 text-slate-200">A: {r.metrics.plans.anual}</span>
                      <span className="px-2 py-0.5 rounded bg-white/5 text-slate-200">Vit: {r.metrics.plans.vitalicio || 0}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Liberados: {(r.allowed_plans || []).map(planLabelShort).join(', ')}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-300">
                    {r.last_login_at ? new Date(r.last_login_at).toLocaleString('pt-BR') : 'Nunca acessou'}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {(r.is_locked || r.failed_login_attempts > 0) && (
                        <button
                          onClick={() => void handleUnlock(r)}
                          disabled={busy}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                          title="Desbloquear login e zerar tentativas"
                        >
                          <Unlock className="h-3 w-3" /> Desbloquear
                        </button>
                      )}
                      <button
                        onClick={() => onViewPins(r.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-400/20 cursor-pointer"
                      >
                        <KeyRound className="h-3 w-3" /> Ver PINs
                      </button>
                      <button
                        onClick={() => openEdit(r)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-amber-400/50 cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" /> Editar
                      </button>
                      <button
                        onClick={() => setResetItem(r)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                        title="Resetar senha para o padrão"
                      >
                        <RotateCcw className="h-3 w-3" /> Resetar Senha
                      </button>
                      <button
                        onClick={() => {
                          setDeleteRevokePins(false);
                          setDeleteItem(r);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        title="Excluir revendedor"
                      >
                        <Trash2 className="h-3 w-3" /> Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Criar Revendedor */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleCreate}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-white/15 bg-[#0D1320] p-5 sm:p-6 space-y-4 safe-bottom"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Novo Revendedor</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="p-1.5 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200 flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Senha inicial padrão: <strong className="font-mono">btv@2024#%</strong>. O revendedor será obrigado a trocar no primeiro login.
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Usuário de Login
              </label>
              <input
                type="text"
                value={newUser}
                onChange={(e) => setNewUser(e.target.value)}
                placeholder="Ex.: joao_revenda"
                pattern="[a-zA-Z0-9._-]{3,40}"
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Nome Completo / Loja
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex.: João Silva"
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Contato (WhatsApp / E-mail)
              </label>
              <input
                type="text"
                value={newContact}
                onChange={(e) => setNewContact(e.target.value)}
                placeholder="(11) 99999-9999"
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Observações (opcional)
              </label>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                Planos que este revendedor poderá criar
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PLAN_CATALOG.map((pl) => {
                  const checked = newPlans.includes(pl.code);
                  return (
                    <button
                      key={pl.code}
                      type="button"
                      onClick={() => setNewPlans((prev) => togglePlanInList(prev, pl.code))}
                      className={`px-3 py-2 rounded-xl border text-left text-xs font-semibold transition cursor-pointer ${
                        checked
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                          : 'border-white/10 bg-[#070A10] text-slate-400 hover:border-white/30'
                      }`}
                    >
                      {checked ? '✓ ' : ''}
                      {pl.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] text-sm font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 min-h-[44px] rounded-xl bg-amber-400 text-[#070A10] text-sm font-bold cursor-pointer"
              >
                {busy ? 'Criando...' : 'Criar Login'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Editar Revendedor */}
      {editItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleUpdate}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-white/15 bg-[#0D1320] p-5 sm:p-6 space-y-4 safe-bottom"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Editar @{editItem.username}</h3>
              <button type="button" onClick={() => setEditItem(null)} className="p-1.5 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Usuário de Login
              </label>
              <input
                type="text"
                value={editUser}
                onChange={(e) => setEditUser(e.target.value)}
                pattern="[a-zA-Z0-9._-]{3,40}"
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Nome
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Contato
              </label>
              <input
                type="text"
                value={editContact}
                onChange={(e) => setEditContact(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Observações
              </label>
              <input
                type="text"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                Planos Permitidos
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PLAN_CATALOG.map((pl) => {
                  const checked = editPlans.includes(pl.code);
                  return (
                    <button
                      key={pl.code}
                      type="button"
                      onClick={() => setEditPlans((prev) => togglePlanInList(prev, pl.code))}
                      className={`px-3 py-2 rounded-xl border text-left text-xs font-semibold transition cursor-pointer ${
                        checked
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                          : 'border-white/10 bg-[#070A10] text-slate-400 hover:border-white/30'
                      }`}
                    >
                      {checked ? '✓ ' : ''}
                      {pl.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={editActive}
                onChange={(e) => setEditActive(e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
              <span>Conta ativa (desmarque para bloquear o acesso do revendedor)</span>
            </label>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditItem(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] text-sm font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 min-h-[44px] rounded-xl bg-amber-400 text-[#070A10] text-sm font-bold cursor-pointer"
              >
                {busy ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Resetar Senha */}
      {resetItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-sky-500/30 bg-[#0D1320] p-5 sm:p-6 space-y-4 safe-bottom">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Resetar Senha de @{resetItem.username}?</h3>
              <button type="button" onClick={() => setResetItem(null)} className="p-1.5 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              A senha será redefinida para o padrão <strong className="font-mono text-amber-300">btv@2024#%</strong>, a sessão atual será encerrada e o revendedor será obrigado a cadastrar uma nova senha no próximo login.
            </p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setResetItem(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] text-sm font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleResetPassword()}
                className="flex-1 min-h-[44px] rounded-xl bg-sky-400 text-[#070A10] text-sm font-bold cursor-pointer"
              >
                {busy ? 'Resetando...' : 'Confirmar Reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Excluir Revendedor */}
      {deleteItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-rose-500/30 bg-[#0D1320] p-5 sm:p-6 space-y-4 safe-bottom">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Excluir @{deleteItem.username}?</h3>
              <button type="button" onClick={() => setDeleteItem(null)} className="p-1.5 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              O login do revendedor <strong>{deleteItem.name}</strong> será removido permanentemente ({deleteItem.metrics.total_pins} PINs criados no histórico).
            </p>
            <label className="flex items-start gap-2.5 text-xs text-slate-200 rounded-xl border border-white/10 bg-[#070A10] p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={deleteRevokePins}
                onChange={(e) => setDeleteRevokePins(e.target.checked)}
                className="h-4 w-4 accent-rose-500 mt-0.5 shrink-0"
              />
              <span>
                Revogar também os PINs ativos/disponíveis criados por este revendedor{' '}
                <span className="text-slate-400">(deixe desmarcado para manter os clientes ativos)</span>
              </span>
            </label>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteItem(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] text-sm font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDelete()}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-white text-sm font-bold cursor-pointer"
              >
                {busy ? 'Excluindo...' : 'Excluir Revendedor'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
