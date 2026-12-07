import React, { useEffect, useState } from 'react';
import { Ban, Check, Clock, Copy, Download, Infinity as InfinityIcon, Pencil, Plus, RotateCcw, Search, Sparkles, X } from 'lucide-react';
import { api, copyToClipboard, PinItem, PLAN_CATALOG } from '../lib/api';

const STATUS_BADGE: Record<string, string> = {
  available: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  expired: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  revoked: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

const STATUS_LABEL: Record<string, string> = {
  available: 'Disponível',
  active: 'Ativo (em uso)',
  expired: 'Expirado',
  revoked: 'Revogado',
};

const ADMIN_VALIDITY_PRESETS = [
  { value: 'lifetime', label: 'Vitalício (sem expiração)' },
  { value: 'trial_24h', label: 'Teste 24 horas (1x por aparelho)' },
  { value: '7', label: '7 dias (após ativação)' },
  { value: '15', label: '15 dias (após ativação)' },
  { value: '30', label: '30 dias (mensal)' },
  { value: '90', label: '90 dias (trimestral)' },
  { value: '180', label: '180 dias (semestral)' },
  { value: '365', label: '365 dias (anual)' },
  { value: 'custom', label: 'Personalizado (N dias)' },
];

interface PinsViewProps {
  role?: 'admin' | 'reseller';
  allowedPlans?: string[];
  resellerFilter?: string;
  onResellerFilterChange?: (val: string) => void;
}

function formatValidity(p: PinItem): string {
  if (p.is_trial || p.validity_hours === 24) {
    if (p.expires_at) {
      const dt = new Date(p.expires_at).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      return p.status === 'expired' ? `Teste expirou ${dt}` : `Teste até ${dt}`;
    }
    return 'Teste 24h (1x por TV)';
  }
  if (p.is_lifetime || (p.validity_days === null && !p.validity_hours && !p.expires_at)) return 'Vitalício';
  if (p.expires_at) {
    const dt = new Date(p.expires_at).toLocaleDateString('pt-BR');
    return p.status === 'expired' ? `Expirou em ${dt}` : `Vence ${dt}`;
  }
  return `${p.validity_days} dias ao ativar`;
}

export const PinsView: React.FC<PinsViewProps> = ({
  role = 'admin',
  allowedPlans,
  resellerFilter = 'all',
  onResellerFilterChange,
}) => {
  const isReseller = role === 'reseller';
  const effectiveAllowed = isReseller
    ? (allowedPlans && allowedPlans.length > 0 ? allowedPlans : ['trial_24h', '30', '90', '180', '365'])
    : PLAN_CATALOG.map((p) => p.code);

  const presets = isReseller
    ? PLAN_CATALOG.filter((p) => effectiveAllowed.includes(p.code)).map((p) => ({ value: p.code, label: p.label }))
    : ADMIN_VALIDITY_PRESETS;

  const canGenerateTrial = effectiveAllowed.includes('trial_24h');

  const [items, setItems] = useState<PinItem[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [creatorFilter, setCreatorFilter] = useState(resellerFilter);
  const [resellerOptions, setResellerOptions] = useState<{ id: number; username: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [label, setLabel] = useState('');
  const [validityPreset, setValidityPreset] = useState(
    isReseller ? (presets[0]?.value || '30') : 'lifetime',
  );
  const [customDays, setCustomDays] = useState(30);
  const [creating, setCreating] = useState(false);
  const [generated, setGenerated] = useState<PinItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Modais responsivos (substituem window.prompt/confirm para funcionar perfeitamente no iOS Safari)
  const [editModal, setEditModal] = useState<PinItem | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editValidityMode, setEditValidityMode] = useState<string>('keep');
  const [editDays, setEditDays] = useState(30);

  const [revokeModal, setRevokeModal] = useState<PinItem | null>(null);
  const [revokeReason, setRevokeReason] = useState(isReseller ? 'Revogado pelo revendedor' : 'Revogado pelo admin');

  const [resetModal, setResetModal] = useState<PinItem | null>(null);
  const [modalBusy, setModalBusy] = useState(false);

  useEffect(() => {
    setCreatorFilter(resellerFilter);
  }, [resellerFilter]);

  useEffect(() => {
    if (!isReseller) {
      api
        .listResellers()
        .then((res) => setResellerOptions(res.items.map((r) => ({ id: r.id, username: r.username, name: r.name }))))
        .catch(() => {});
    }
  }, [isReseller]);

  const load = async (st = status, search = q, rf = creatorFilter) => {
    setLoading(true);
    try {
      const res = await api.listPins(st, search, 1, isReseller ? 'all' : rf);
      setItems(res.items);
      setTotal(res.total);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao carregar PINs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(status, q, creatorFilter);
  }, [status, creatorFilter]);

  useEffect(() => {
    if (isReseller && presets.length > 0 && !presets.some((p) => p.value === validityPreset)) {
      setValidityPreset(presets[0].value);
    }
  }, [isReseller, allowedPlans]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      let res;
      if (validityPreset === 'trial_24h') {
        res = await api.generatePins(qty, label, null, { is_trial: true, validity_hours: 24 });
      } else {
        const vDays =
          validityPreset === 'lifetime'
            ? null
            : validityPreset === 'custom'
              ? Math.max(1, Math.min(3650, customDays || 30))
              : Number(validityPreset);
        res = await api.generatePins(qty, label, vDays);
      }
      setGenerated(res.pins);
      setLabel('');
      await load();
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao gerar PINs');
    } finally {
      setCreating(false);
    }
  };

  const handleQuickTrial = async () => {
    setCreating(true);
    setFeedback(null);
    try {
      const res = await api.generatePins(1, label.trim() || 'Teste 24h', null, {
        is_trial: true,
        validity_hours: 24,
      });
      setGenerated(res.pins);
      setLabel('');
      await load();
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao gerar teste 24h');
    } finally {
      setCreating(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    if (await copyToClipboard(text)) {
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1600);
    }
  };

  const exportCsv = (list: PinItem[]) => {
    const lines = ['pin_code,status,validade,expires_at,label,created_at'];
    for (const p of list) {
      const lbl = (p.label || '').replace(/"/g, '""');
      const val = formatValidity(p).replace(/"/g, '""');
      lines.push(`"${p.pin_code || p.pin_mask}","${p.status}","${val}","${p.expires_at || ''}","${lbl}","${p.created_at}"`);
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `baruktv-pins-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openEdit = (p: PinItem) => {
    setEditModal(p);
    setEditLabel(p.label || '');
    setEditValidityMode('keep');
    setEditDays(p.validity_days || 30);
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setModalBusy(true);
    try {
      const payload: {
        label?: string;
        validity_days?: number | null;
        validity_hours?: number | null;
        is_trial?: boolean;
        make_lifetime?: boolean;
      } = {
        label: editLabel,
      };
      if (editValidityMode === 'lifetime') {
        payload.make_lifetime = true;
      } else if (editValidityMode === 'trial_24h') {
        payload.is_trial = true;
        payload.validity_hours = 24;
      } else if (editValidityMode === 'days') {
        payload.validity_days = Math.max(1, Math.min(3650, editDays || 30));
      } else if (['30', '90', '180', '365'].includes(editValidityMode)) {
        payload.validity_days = Number(editValidityMode);
      }
      await api.updatePin(editModal.id, payload);
      setEditModal(null);
      await load();
    } finally {
      setModalBusy(false);
    }
  };

  const submitRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeModal) return;
    setModalBusy(true);
    try {
      await api.revokePin(revokeModal.id, revokeReason);
      setRevokeModal(null);
      await load();
    } finally {
      setModalBusy(false);
    }
  };

  const submitReset = async () => {
    if (!resetModal) return;
    setModalBusy(true);
    try {
      await api.resetPinDevice(resetModal.id);
      setResetModal(null);
      await load();
    } finally {
      setModalBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white">{isReseller ? 'Meus PINs' : 'Gerador & Gestão de PINs'}</h1>
          <p className="text-xs text-slate-400">
            {isReseller
              ? `Crie, edite, resete e revogue apenas os seus PINs. Planos liberados: ${presets.map((p) => p.label.split(' ')[0]).join(', ')}.`
              : 'PINs existentes permanecem vitalícios. Novos PINs podem ser Teste 24h, temporários ou vitalícios.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {canGenerateTrial && (
            <button
              type="button"
              disabled={creating}
              onClick={() => void handleQuickTrial()}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-purple-400/40 bg-purple-500/15 hover:bg-purple-500/25 px-4 py-2.5 min-h-[42px] text-xs font-bold text-purple-200 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" /> Gerar Teste 24h
            </button>
          )}
          <button
            onClick={() => exportCsv(items)}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#0D1320] px-4 py-2.5 min-h-[42px] text-xs font-semibold text-slate-200 hover:border-amber-400/50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Exportar CSV
          </button>
        </div>
      </div>

      {/* Gerador */}
      <form onSubmit={handleGenerate} className="rounded-2xl border border-white/10 bg-[#0D1320] p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
              Quantidade
            </label>
            <input
              type="number"
              min={1}
              max={isReseller ? 50 : 100}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Math.min(isReseller ? 50 : 100, Number(e.target.value) || 1)))}
              className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className={validityPreset === 'custom' ? 'sm:col-span-3' : 'sm:col-span-4'}>
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
              {isReseller ? 'Plano' : 'Validade do PIN'}
            </label>
            <select
              value={validityPreset}
              onChange={(e) => setValidityPreset(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              {presets.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {!isReseller && validityPreset === 'custom' && (
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Dias
              </label>
              <input
                type="number"
                min={1}
                max={3650}
                value={customDays}
                onChange={(e) => setCustomDays(Math.max(1, Math.min(3650, Number(e.target.value) || 1)))}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          <div className={validityPreset === 'custom' ? 'sm:col-span-3' : 'sm:col-span-4'}>
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
              Etiqueta / Cliente
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ex.: Cliente João - Sala"
              className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={creating}
              className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#070A10] font-bold py-2 px-4 text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {creating ? 'Gerando...' : 'Gerar'}
            </button>
          </div>
        </div>

        {generated.length > 0 && (
          <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-bold text-emerald-300">
                {generated.length} PIN(s) gerado(s) ({formatValidity(generated[0])}):
              </span>
              <button
                type="button"
                onClick={() => void copyText('batch', generated.map((g) => g.pin_code).join('\n'))}
                className="text-xs font-semibold text-emerald-200 hover:text-white inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedId === 'batch' ? 'Copiado!' : 'Copiar todos'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {generated.map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between rounded-lg bg-[#070A10]/90 border border-white/10 px-3 py-2 font-mono text-sm text-amber-300"
                >
                  <span>{g.pin_code}</span>
                  <button
                    type="button"
                    onClick={() => void copyText(`gen-${g.id}`, g.pin_code)}
                    className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                    title="Copiar PIN"
                  >
                    {copiedId === `gen-${g.id}` ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>

      {feedback && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {feedback}
        </div>
      )}

      {/* Filtros e Busca */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'Todos'],
            ['available', 'Disponível'],
            ['active', 'Ativo'],
            ['expired', 'Expirado'],
            ['revoked', 'Revogado'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setStatus(k)}
              className={`px-3.5 py-2 min-h-[38px] rounded-full text-xs font-semibold border transition cursor-pointer ${
                status === k
                  ? 'bg-amber-400 text-[#070A10] border-amber-400'
                  : 'bg-[#0D1320] text-slate-300 border-white/10 hover:border-white/30'
              }`}
            >
              {lbl}
            </button>
          ))}
          {!isReseller && (
            <select
              value={creatorFilter}
              onChange={(e) => {
                setCreatorFilter(e.target.value);
                onResellerFilterChange?.(e.target.value);
              }}
              className="min-h-[38px] rounded-full border border-white/10 bg-[#0D1320] px-3.5 py-1.5 text-xs text-slate-200 focus:outline-none"
            >
              <option value="all">Todos criadores</option>
              <option value="admin">Criados pelo Admin</option>
              {resellerOptions.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  Revendedor: {r.name} (@{r.username})
                </option>
              ))}
            </select>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load(status, q);
          }}
          className="flex items-center gap-2 w-full lg:w-auto"
        >
          <div className="relative flex-1 lg:w-64">
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar etiqueta, modelo ou PIN..."
              className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#0D1320] pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-3.5" />
          </div>
          <button
            type="submit"
            className="min-h-[42px] rounded-xl border border-white/10 bg-[#0D1320] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400/50 cursor-pointer shrink-0"
          >
            Filtrar
          </button>
        </form>
      </div>

      {/* Cards Mobile (iPhone / iOS Safari) */}
      <div className="md:hidden space-y-3">
        {loading && <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-6 text-center text-xs text-slate-400">Carregando PINs...</div>}
        {!loading && items.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-6 text-center text-xs text-slate-400">
            Nenhum PIN encontrado ({total} no filtro).
          </div>
        )}
        {items.map((p) => (
          <div key={p.id} className="rounded-2xl border border-white/10 bg-[#0D1320] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono font-black text-base text-white tracking-wide break-all">
                  {p.pin_code || p.pin_mask}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${STATUS_BADGE[p.status]}`}>
                    {STATUS_LABEL[p.status] || p.status}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] ${
                      p.is_trial
                        ? 'border-purple-500/30 bg-purple-500/15 text-purple-200'
                        : 'border-white/10 bg-white/5 text-slate-200'
                    }`}
                  >
                    {p.is_lifetime ? <InfinityIcon className="h-3 w-3 text-emerald-400" /> : <Clock className={`h-3 w-3 ${p.is_trial ? 'text-purple-300' : 'text-amber-400'}`} />}
                    {formatValidity(p)}
                  </span>
                </div>
              </div>
              {p.pin_code && (
                <button
                  type="button"
                  onClick={() => void copyText(`m-${p.id}`, p.pin_code)}
                  className="shrink-0 min-h-[40px] px-3 rounded-xl border border-white/10 bg-[#070A10] text-xs font-semibold text-amber-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === `m-${p.id}` ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  {copiedId === `m-${p.id}` ? 'Copiado' : 'Copiar'}
                </button>
              )}
            </div>

            <div className="text-xs text-slate-300 space-y-1 border-t border-white/5 pt-2.5">
              <div>
                <span className="text-slate-500">Etiqueta: </span>
                <span className="font-medium text-white">{p.label || 'Sem etiqueta'}</span>
              </div>
              {p.device_id ? (
                <div>
                  <span className="text-slate-500">TV/Box: </span>
                  <span className="text-slate-200">
                    {p.device?.model || 'Aparelho'} ({p.platform || 'tv'}) · v{p.device?.app_version || '?'}
                  </span>
                </div>
              ) : (
                <div className="text-slate-500">Sem dispositivo vinculado</div>
              )}
              <div className="text-[11px] text-slate-500">
                Criado em {new Date(p.created_at).toLocaleDateString('pt-BR')}
                {!isReseller && p.created_by ? ` · Por ${p.created_by}` : ''}
                {p.activated_at ? ` · Ativado ${new Date(p.activated_at).toLocaleDateString('pt-BR')}` : ''}
                {p.reset_count > 0 ? ` · Resets: ${p.reset_count}` : ''}
              </div>
              {p.revoke_reason && <div className="text-[11px] text-rose-400">{p.revoke_reason}</div>}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => openEdit(p)}
                className="min-h-[40px] rounded-xl border border-white/10 bg-[#070A10] text-xs font-semibold text-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" /> Editar
              </button>
              {(p.device_id || p.status === 'revoked' || p.status === 'expired') ? (
                <button
                  type="button"
                  onClick={() => setResetModal(p)}
                  className="min-h-[40px] rounded-xl border border-sky-500/30 bg-sky-500/10 text-xs font-semibold text-sky-300 inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Resetar
                </button>
              ) : (
                <div />
              )}
              {p.status !== 'revoked' ? (
                <button
                  type="button"
                  onClick={() => {
                    setRevokeReason(isReseller ? 'Revogado pelo revendedor' : 'Revogado pelo admin');
                    setRevokeModal(p);
                  }}
                  className="min-h-[40px] rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs font-semibold text-rose-300 inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Ban className="h-3.5 w-3.5" /> Revogar
                </button>
              ) : (
                <div />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Tabela Desktop */}
      <div className="hidden md:block rounded-2xl border border-white/10 bg-[#0D1320] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070A10]/60 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">PIN</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Validade</th>
                <th className="px-4 py-3">Etiqueta / Observação</th>
                <th className="px-4 py-3">Dispositivo Vinculado</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    Carregando PINs...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    Nenhum PIN encontrado ({total} no filtro).
                  </td>
                </tr>
              )}
              {items.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono font-bold text-slate-100 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span>{p.pin_code || p.pin_mask}</span>
                      {p.pin_code && (
                        <button
                          onClick={() => void copyText(`row-${p.id}`, p.pin_code)}
                          className="text-slate-400 hover:text-amber-300 cursor-pointer"
                          title="Copiar código"
                        >
                          {copiedId === `row-${p.id}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                    {p.reset_count > 0 && (
                      <div className="text-[10px] text-amber-400/80 font-sans">Resets: {p.reset_count}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${STATUS_BADGE[p.status]}`}>
                      {STATUS_LABEL[p.status] || p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1.5 ${p.is_trial ? 'text-purple-300 font-medium' : 'text-slate-200'}`}>
                      {p.is_lifetime ? <InfinityIcon className="h-3.5 w-3.5 text-emerald-400" /> : <Clock className={`h-3.5 w-3.5 ${p.is_trial ? 'text-purple-400' : 'text-amber-400'}`} />}
                      {formatValidity(p)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300 max-w-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate">{p.label || <span className="text-slate-500">Sem etiqueta</span>}</span>
                    </div>
                    {!isReseller && (
                      <div className="text-[10px] text-slate-400">
                        {p.reseller_id ? `Revendedor: @${p.created_by}` : 'Criado por: Admin'}
                      </div>
                    )}
                    {p.revoke_reason && <div className="text-[10px] text-rose-400">{p.revoke_reason}</div>}
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {p.device_id ? (
                      <div>
                        <div className="font-semibold text-white">
                          {p.device?.model || 'Aparelho'} <span className="text-slate-400">({p.platform || 'tv'})</span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          ID: {p.device_id.slice(0, 12)}… · v{p.device?.app_version || '?'}
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-500">Não vinculado</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-amber-400/50 cursor-pointer"
                        title="Editar etiqueta e validade"
                      >
                        <Pencil className="h-3 w-3" /> Editar
                      </button>
                      {(p.device_id || p.status === 'revoked' || p.status === 'expired') && (
                        <button
                          onClick={() => setResetModal(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                          title="Desvincular aparelho / resetar PIN"
                        >
                          <RotateCcw className="h-3 w-3" /> Resetar TV
                        </button>
                      )}
                      {p.status !== 'revoked' && (
                        <button
                          onClick={() => {
                            setRevokeReason(isReseller ? 'Revogado pelo revendedor' : 'Revogado pelo admin');
                            setRevokeModal(p);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                          title="Revogar PIN"
                        >
                          <Ban className="h-3 w-3" /> Revogar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Editar Etiqueta & Validade */}
      {editModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={submitEdit}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-white/15 bg-[#0D1320] p-5 sm:p-6 space-y-4 safe-bottom"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Editar PIN {editModal.pin_mask}</h3>
              <button type="button" onClick={() => setEditModal(null)} className="p-1.5 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Etiqueta / Observação
              </label>
              <input
                type="text"
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Alterar Validade
              </label>
              <select
                value={editValidityMode}
                onChange={(e) => setEditValidityMode(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="keep">Manter atual ({formatValidity(editModal)})</option>
                {isReseller ? (
                  <>
                    {presets.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </>
                ) : (
                  <>
                    <option value="trial_24h">Converter para Teste 24h (1x por TV)</option>
                    <option value="lifetime">Converter para Vitalício</option>
                    <option value="days">Definir / renovar por N dias</option>
                  </>
                )}
              </select>
            </div>
            {!isReseller && editValidityMode === 'days' && (
              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                  Dias de validade (a partir de agora se já ativo)
                </label>
                <input
                  type="number"
                  min={1}
                  max={3650}
                  value={editDays}
                  onChange={(e) => setEditDays(Math.max(1, Math.min(3650, Number(e.target.value) || 1)))}
                  className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            )}
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] text-sm font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={modalBusy}
                className="flex-1 min-h-[44px] rounded-xl bg-amber-400 text-[#070A10] text-sm font-bold cursor-pointer"
              >
                {modalBusy ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Revogar */}
      {revokeModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={submitRevoke}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-rose-500/30 bg-[#0D1320] p-5 sm:p-6 space-y-4 safe-bottom"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Revogar PIN {revokeModal.pin_mask}</h3>
              <button type="button" onClick={() => setRevokeModal(null)} className="p-1.5 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              O dispositivo vinculado perderá o acesso ao catálogo imediatamente.
            </p>
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Motivo (opcional)
              </label>
              <input
                type="text"
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white focus:border-rose-400 focus:outline-none"
              />
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRevokeModal(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] text-sm font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={modalBusy}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-white text-sm font-bold cursor-pointer"
              >
                {modalBusy ? 'Revogando...' : 'Confirmar Revogação'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Resetar TV */}
      {resetModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-sky-500/30 bg-[#0D1320] p-5 sm:p-6 space-y-4 safe-bottom">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Desvincular Aparelho?</h3>
              <button type="button" onClick={() => setResetModal(null)} className="p-1.5 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              O PIN <strong className="font-mono text-white">{resetModal.pin_mask}</strong> voltará para{' '}
              <strong>Disponível</strong> e poderá ser ativado novamente em outra TV ou TV Box.
            </p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setResetModal(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#070A10] text-sm font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={modalBusy}
                onClick={() => void submitReset()}
                className="flex-1 min-h-[44px] rounded-xl bg-sky-400 text-[#070A10] text-sm font-bold cursor-pointer"
              >
                {modalBusy ? 'Resetando...' : 'Desvincular TV'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
