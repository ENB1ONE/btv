import React, { useEffect, useState } from 'react';
import { AlertCircle, Search, ShieldAlert, Tv } from 'lucide-react';
import { api, DeviceItem, ErrorEventItem } from '../lib/api';

export const DevicesHealthView: React.FC = () => {
  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [errors, setErrors] = useState<ErrorEventItem[]>([]);
  const [mode, setMode] = useState('all');
  const [platform, setPlatform] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [dRes, eRes] = await Promise.all([api.listDevices(mode, platform, q, 1), api.healthErrors(7, platform)]);
      setDevices(dRes.items);
      setErrors(eRes.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [mode, platform]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-white">Base Instalada & Saúde</h1>
        <p className="text-xs text-slate-400">
          Dispositivos únicos conectados (licenciados e modo gratuito) e falhas recentes de reprodução/lista.
        </p>
      </div>

      {/* Filtros */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'Todos'],
            ['licensed', 'Com PIN'],
            ['free', 'Gratuito'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setMode(k)}
              className={`px-3.5 py-2 min-h-[38px] rounded-full text-xs font-semibold border cursor-pointer ${
                mode === k ? 'bg-amber-400 text-[#070A10] border-amber-400' : 'bg-[#0D1320] text-slate-300 border-white/10'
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
          </select>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
          className="flex items-center gap-2 w-full lg:w-auto"
        >
          <div className="relative flex-1 lg:w-56">
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar modelo ou ID..."
              className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#0D1320] pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-3.5" />
          </div>
          <button
            type="submit"
            className="min-h-[42px] rounded-xl border border-white/10 bg-[#0D1320] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400/50 cursor-pointer shrink-0"
          >
            Buscar
          </button>
        </form>
      </div>

      {/* Dispositivos (Cards no mobile + Tabela no desktop) */}
      <div className="rounded-2xl border border-white/10 bg-[#0D1320] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2 text-xs font-bold text-white">
          <Tv className="h-4 w-4 text-sky-400" /> Dispositivos ({devices.length})
        </div>

        <div className="md:hidden divide-y divide-white/5">
          {loading && <div className="p-5 text-center text-xs text-slate-400">Carregando dispositivos...</div>}
          {!loading && devices.length === 0 && (
            <div className="p-5 text-center text-xs text-slate-400">Nenhum dispositivo registrado neste filtro ainda.</div>
          )}
          {devices.map((d) => (
            <div key={d.device_id} className="p-4 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-white truncate">
                  {d.manufacturer ? `${d.manufacturer} ` : ''}
                  {d.model || 'Dispositivo'}
                </div>
                {d.license_mode === 'licensed' ? (
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                    Licenciado
                  </span>
                ) : (
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-slate-500/15 border border-white/10 text-slate-300 text-[11px]">
                    Gratuito
                  </span>
                )}
              </div>
              <div className="text-slate-300">
                {d.platform} · App v{d.app_version || '?'} · {d.os_version || '?'}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-mono">{d.pin_mask || d.device_id.slice(0, 12) + '…'}</span>
                <span>{new Date(d.last_seen_at).toLocaleDateString('pt-BR')}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070A10]/60 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Dispositivo / Modelo</th>
                <th className="px-4 py-2.5">Plataforma / Versão</th>
                <th className="px-4 py-2.5">Licença</th>
                <th className="px-4 py-2.5">Última Conexão</th>
                <th className="px-4 py-2.5">Integridade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                    Carregando dispositivos...
                  </td>
                </tr>
              )}
              {!loading && devices.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                    Nenhum dispositivo registrado neste filtro ainda.
                  </td>
                </tr>
              )}
              {devices.map((d) => (
                <tr key={d.device_id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-white">
                      {d.manufacturer ? `${d.manufacturer} ` : ''}
                      {d.model || 'Dispositivo'}
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">{d.device_id.slice(0, 16)}…</div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    <div>{d.platform}</div>
                    <div className="text-[10px] text-slate-400">
                      App v{d.app_version || '?'} · SO {d.os_version || '?'}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {d.license_mode === 'licensed' ? (
                      <div>
                        <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                          Licenciado
                        </span>
                        {d.pin_mask && <div className="font-mono text-[10px] text-slate-400 mt-0.5">{d.pin_mask}</div>}
                      </div>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-slate-500/15 border border-white/10 text-slate-300 text-[11px]">
                        Gratuito (Free)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-300 text-[11px]">
                    {new Date(d.last_seen_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="px-4 py-3 text-[11px]">
                    {d.tamper_flags ? (
                      <span className="inline-flex items-center gap-1 text-amber-400">
                        <ShieldAlert className="h-3.5 w-3.5" /> {d.tamper_flags}
                      </span>
                    ) : (
                      <span className="text-emerald-400">OK</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Erros recentes */}
      <div className="rounded-2xl border border-white/10 bg-[#0D1320] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2 text-xs font-bold text-white">
          <AlertCircle className="h-4 w-4 text-rose-400" /> Falhas de Lista, Reprodução e Ativação (7 dias)
        </div>
        <div className="md:hidden divide-y divide-white/5">
          {errors.length === 0 && (
            <div className="p-5 text-center text-xs text-slate-400">Nenhuma falha registrada nos últimos 7 dias.</div>
          )}
          {errors.map((e) => (
            <div key={e.id} className="p-4 space-y-1 text-xs">
              <div className="flex items-center justify-between">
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
              {errors.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-5 text-center text-slate-400">
                    Nenhuma falha registrada nos últimos 7 dias.
                  </td>
                </tr>
              )}
              {errors.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap text-[11px]">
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
                  <td className="px-4 py-2.5 text-slate-300">
                    <span className="font-mono text-amber-300">{e.error_code}</span> {e.detail}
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
