import React, { useEffect, useState } from 'react';
import { Link2, Save } from 'lucide-react';
import { api, PlaylistSource } from '../lib/api';

export const PlaylistsAuditView: React.FC = () => {
  const [sources, setSources] = useState<PlaylistSource[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const p = await api.getPlaylists();
    setSources(p.sources);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await api.updatePlaylists(sources);
      setMsg('Fontes atualizadas e criptografadas no servidor com sucesso.');
      await load();
    } catch (err: any) {
      setMsg(err?.message || 'Erro ao salvar fontes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-white">Fontes Entregues (Criptografadas)</h1>
        <p className="text-xs text-slate-400">
          URLs armazenadas cifradas na VPS e entregues via AES-256-GCM/ECIES apenas após validação do PIN.
        </p>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-white/10 bg-[#0D1320] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Link2 className="h-4 w-4 text-amber-400" /> Fontes Dinâmicas
          </h2>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#070A10] font-bold px-4 py-2.5 min-h-[42px] text-xs cursor-pointer w-full sm:w-auto"
          >
            <Save className="h-3.5 w-3.5" /> {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>

        {msg && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">{msg}</div>}

        <div className="space-y-3">
          {sources.map((s, idx) => (
            <div key={s.key} className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-xl border border-white/10 bg-[#070A10]/80 p-3">
              <div className="md:col-span-3">
                <div className="text-xs font-bold text-white">{s.name}</div>
                <div className="text-[10px] font-mono text-slate-500">
                  {s.key} ({s.kind})
                </div>
              </div>
              <div className="md:col-span-7">
                <input
                  type="url"
                  value={s.url}
                  onChange={(e) => {
                    const copy = [...sources];
                    copy[idx] = { ...copy[idx], url: e.target.value };
                    setSources(copy);
                  }}
                  className="w-full min-h-[42px] rounded-lg border border-white/10 bg-[#0D1320] px-3 py-2 text-xs font-mono text-slate-100 focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 flex items-center md:justify-end">
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={s.enabled}
                    onChange={(e) => {
                      const copy = [...sources];
                      copy[idx] = { ...copy[idx], enabled: e.target.checked };
                      setSources(copy);
                    }}
                    className="h-4 w-4 accent-amber-400"
                  />
                  Ativa
                </label>
              </div>
            </div>
          ))}
        </div>
      </form>
    </div>
  );
};
