import React, { useEffect, useState } from 'react';
import { Ban, Check, Copy, Download, Pencil, Plus, RotateCcw, Search } from 'lucide-react';
import { api, PinItem } from '../lib/api';

const STATUS_BADGE: Record<string, string> = {
  available: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  revoked: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

const STATUS_LABEL: Record<string, string> = {
  available: 'Disponível',
  active: 'Ativo (em uso)',
  revoked: 'Revogado',
};

export const PinsView: React.FC = () => {
  const [items, setItems] = useState<PinItem[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [label, setLabel] = useState('');
  const [creating, setCreating] = useState(false);
  const [generated, setGenerated] = useState<PinItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = async (st = status, search = q) => {
    setLoading(true);
    try {
      const res = await api.listPins(st, search, 1);
      setItems(res.items);
      setTotal(res.total);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao carregar PINs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [status]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const res = await api.generatePins(qty, label);
      setGenerated(res.pins);
      setLabel('');
      await load();
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao gerar PINs');
    } finally {
      setCreating(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const exportCsv = (list: PinItem[]) => {
    const lines = ['pin_code,status,label,created_at'];
    for (const p of list) {
      const lbl = (p.label || '').replace(/"/g, '""');
      lines.push(`"${p.pin_code || p.pin_mask}","${p.status}","${lbl}","${p.created_at}"`);
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `baruktv-pins-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRevoke = async (p: PinItem) => {
    const reason = window.prompt(`Motivo da revogação para ${p.pin_mask} (opcional):`, 'Revogado pelo admin');
    if (reason === null) return;
    await api.revokePin(p.id, reason);
    await load();
  };

  const handleReset = async (p: PinItem) => {
    if (!window.confirm(`Desvincular o aparelho do PIN ${p.pin_mask} para permitir ativação em outra TV/Box?`)) return;
    await api.resetPinDevice(p.id);
    await load();
  };

  const handleEditLabel = async (p: PinItem) => {
    const next = window.prompt(`Etiqueta / observação para ${p.pin_mask}:`, p.label || '');
    if (next === null) return;
    await api.updatePinLabel(p.id, next);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Gerador & Gestão de PINs</h1>
          <p className="text-xs text-slate-400">
            Cada PIN é único, gerado com entropia Crockford (12 caracteres) e vinculado a 1 único aparelho.
          </p>
        </div>
        <button
          onClick={() => exportCsv(items)}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0D1320] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-amber-400/50 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" /> Exportar CSV
        </button>
      </div>

      {/* Gerador */}
      <form onSubmit={handleGenerate} className="rounded-2xl border border-white/10 bg-[#0D1320] p-5">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
              Quantidade
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
              className="w-full rounded-xl border border-white/10 bg-[#070A10] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-7">
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
              Etiqueta / Observação (para quem foi enviado)
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ex.: Cliente João - Sala / Lote Dezembro"
              className="w-full rounded-xl border border-white/10 bg-[#070A10] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#070A10] font-bold py-2 px-4 text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {creating ? 'Gerando...' : 'Gerar PIN(s)'}
            </button>
          </div>
        </div>

        {generated.length > 0 && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold text-emerald-300">
                {generated.length} PIN(s) gerado(s) com sucesso:
              </span>
              <button
                type="button"
                onClick={() => void copyText('batch', generated.map((g) => g.pin_code).join('\n'))}
                className="text-xs font-semibold text-emerald-200 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedId === 'batch' ? 'Copiado!' : 'Copiar todos'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {generated.map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between rounded-lg bg-[#070A10]/90 border border-white/10 px-3 py-1.5 font-mono text-xs text-amber-300"
                >
                  <span>{g.pin_code}</span>
                  <button
                    type="button"
                    onClick={() => void copyText(`gen-${g.id}`, g.pin_code)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                    title="Copiar PIN"
                  >
                    {copiedId === `gen-${g.id}` ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'Todos'],
            ['available', 'Disponível'],
            ['active', 'Ativo (em uso)'],
            ['revoked', 'Revogado / Bloqueado'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setStatus(k)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                status === k
                  ? 'bg-amber-400 text-[#070A10] border-amber-400'
                  : 'bg-[#0D1320] text-slate-300 border-white/10 hover:border-white/30'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load(status, q);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative">
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar etiqueta, modelo ou PIN..."
              className="rounded-xl border border-white/10 bg-[#0D1320] pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none w-64"
            />
            <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2" />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-white/10 bg-[#0D1320] px-3 py-1.5 text-xs text-slate-200 hover:border-amber-400/50 cursor-pointer"
          >
            Filtrar
          </button>
        </form>
      </div>

      {/* Tabela */}
      <div className="rounded-2xl border border-white/10 bg-[#0D1320] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070A10]/60 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">PIN</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Etiqueta / Observação</th>
                <th className="px-4 py-3">Dispositivo Vinculado</th>
                <th className="px-4 py-3">Criado / Ativado</th>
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
                  <td className="px-4 py-3 text-slate-300 max-w-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate">{p.label || <span className="text-slate-500">Sem etiqueta</span>}</span>
                      <button
                        onClick={() => void handleEditLabel(p)}
                        className="text-slate-500 hover:text-amber-300 cursor-pointer"
                        title="Editar etiqueta"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    </div>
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
                  <td className="px-4 py-3 text-slate-400 whitespace-nowrap text-[11px]">
                    <div>Criado: {new Date(p.created_at).toLocaleDateString('pt-BR')}</div>
                    {p.activated_at && <div>Ativado: {new Date(p.activated_at).toLocaleDateString('pt-BR')}</div>}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {(p.device_id || p.status === 'revoked') && (
                        <button
                          onClick={() => void handleReset(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                          title="Desvincular aparelho / resetar PIN"
                        >
                          <RotateCcw className="h-3 w-3" /> Resetar TV
                        </button>
                      )}
                      {p.status !== 'revoked' && (
                        <button
                          onClick={() => void handleRevoke(p)}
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
    </div>
  );
};
