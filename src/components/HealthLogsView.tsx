import React, { useEffect, useState } from 'react';
import { AlertCircle, History, RefreshCw } from 'lucide-react';
import { api, AuditItem, ErrorEventItem } from '../lib/api';

export const HealthLogsView: React.FC = () => {
  const [errors, setErrors] = useState<ErrorEventItem[]>([]);
  const [audit, setAudit] = useState<AuditItem[]>([]);
  const [days, setDays] = useState(7);
  const [platform, setPlatform] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [eRes, aRes] = await Promise.all([api.healthErrors(days, platform), api.auditLogs()]);
      setErrors(eRes.items);
      setAudit(aRes.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [days, platform]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white">Saúde & Logs</h1>
          <p className="text-xs text-slate-400">
            Falhas de reprodução, carregamento de lista, ativação e auditoria administrativa.
          </p>
        </div>
        <button
          onClick={() => void load()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#0D1320] px-3.5 py-2 min-h-[38px] text-xs font-medium text-slate-200 hover:border-amber-400/50 cursor-pointer w-full sm:w-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
          Atualizar
        </button>
      </div>

      {/* Filtros de Saúde */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          [1, '24h'],
          [7, '7 dias'],
          [30, '30 dias'],
        ].map(([d, lbl]) => (
          <button
            key={d}
            onClick={() => setDays(Number(d))}
            className={`px-3.5 py-2 min-h-[38px] rounded-full text-xs font-semibold border cursor-pointer ${
              days === Number(d)
                ? 'bg-amber-400 text-[#070A10] border-amber-400'
                : 'bg-[#0D1320] text-slate-300 border-white/10'
            }`}
          >
            {lbl}
          </button>
        ))}

        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          className="min-h-[38px] rounded-full border border-white/10 bg-[#0D1320] px-3.5 py-1.5 text-xs text-slate-200 focus:outline-none"
        >
          <option value="all">Todas plataformas</option>
          <option value="android_tv">Android TV</option>
          <option value="tizen">Samsung Tizen</option>
          <option value="webos">LG webOS</option>
          <option value="roku">Roku TV</option>
        </select>
      </div>

      {/* Seção 1: Falhas de Lista, Reprodução e Ativação */}
      <div className="rounded-2xl border border-white/10 bg-[#0D1320] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2 text-xs font-bold text-white">
          <AlertCircle className="h-4 w-4 text-rose-400" /> Falhas de Lista, Reprodução e Ativação ({errors.length})
        </div>

        <div className="md:hidden divide-y divide-white/5">
          {loading && <div className="p-5 text-center text-xs text-slate-400">Carregando falhas...</div>}
          {!loading && errors.length === 0 && (
            <div className="p-5 text-center text-xs text-slate-400">
              Nenhuma falha registrada nos últimos {days === 1 ? '24h' : `${days} dias`}.
            </div>
          )}
          {errors.map((e) => (
            <div key={e.id} className="p-4 space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 font-mono text-[10px]">
                  {e.event_type}
                </span>
                <span className="text-[11px] text-slate-400">{new Date(e.created_at).toLocaleString('pt-BR')}</span>
              </div>
              <div className="text-slate-300 font-medium">
                {e.model || e.device_id.slice(0, 10)} · {e.platform} v{e.app_version}
              </div>
              <div className="text-slate-400 break-words">
                <span className="font-mono text-amber-300">{e.error_code}</span> {e.detail}
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070A10]/60 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Quando</th>
                <th className="px-4 py-2.5">Tipo</th>
                <th className="px-4 py-2.5">Aparelho</th>
                <th className="px-4 py-2.5">Código / Detalhe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading && (
                <tr>
                  <td colSpan={4} className="px-4 py-5 text-center text-slate-400">
                    Carregando falhas...
                  </td>
                </tr>
              )}
              {!loading && errors.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-5 text-center text-slate-400">
                    Nenhuma falha registrada nos últimos {days === 1 ? '24h' : `${days} dias`}.
                  </td>
                </tr>
              )}
              {errors.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-2.5 text-slate-400 text-[11px] whitespace-nowrap">
                    {new Date(e.created_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 font-mono text-[10px]">
                      {e.event_type}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-300">
                    {e.model || e.device_id.slice(0, 10)} · {e.platform} v{e.app_version}
                  </td>
                  <td className="px-4 py-2.5 text-slate-400 max-w-md break-words">
                    <span className="font-mono text-amber-300">{e.error_code}</span> {e.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Seção 2: Logs de Auditoria Administrativa */}
      <div className="rounded-2xl border border-white/10 bg-[#0D1320] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2 text-xs font-bold text-white">
          <History className="h-4 w-4 text-slate-400" /> Logs de Auditoria Administrativa ({audit.length})
        </div>

        <div className="md:hidden divide-y divide-white/5">
          {!loading && audit.length === 0 && (
            <div className="p-5 text-center text-xs text-slate-400">Nenhum evento de auditoria registrado.</div>
          )}
          {audit.map((a) => (
            <div key={a.id} className="p-4 space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-amber-300">{a.actor}</span>
                <span className="text-[11px] text-slate-400">{new Date(a.created_at).toLocaleString('pt-BR')}</span>
              </div>
              <div className="font-mono text-slate-200">{a.action}</div>
              <div className="font-mono text-[11px] text-slate-400 break-all">
                {a.target} {a.ip ? `· ${a.ip}` : ''}
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070A10]/60 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Data/Hora</th>
                <th className="px-4 py-2.5">Ator</th>
                <th className="px-4 py-2.5">Ação</th>
                <th className="px-4 py-2.5">Alvo / IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {!loading && audit.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-5 text-center text-slate-400">
                    Nenhum evento de auditoria registrado.
                  </td>
                </tr>
              )}
              {audit.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2 text-slate-400 text-[11px] whitespace-nowrap">
                    {new Date(a.created_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="px-4 py-2 font-semibold text-amber-300">{a.actor}</td>
                  <td className="px-4 py-2 font-mono text-slate-200">{a.action}</td>
                  <td className="px-4 py-2 text-slate-400 font-mono text-[11px]">
                    {a.target} {a.ip ? `· ${a.ip}` : ''}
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
