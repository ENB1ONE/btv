import React, { useEffect, useState } from 'react';
import { Download, Link2, Save } from 'lucide-react';
import { api, PlaylistSource } from '../lib/api';

export const PlaylistsAuditView: React.FC = () => {
  const [sources, setSources] = useState<PlaylistSource[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [downloaderCode, setDownloaderCode] = useState('2146919');
  const [savingCode, setSavingCode] = useState(false);
  const [codeMsg, setCodeMsg] = useState<string | null>(null);
  const [codeErr, setCodeErr] = useState<string | null>(null);

  const load = async () => {
    const [p, s] = await Promise.all([api.getPlaylists(), api.getSettings()]);
    setSources(p.sources);
    if (s?.downloader_code) setDownloaderCode(s.downloader_code);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSaveCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = downloaderCode.replace(/[^0-9]/g, '');
    if (clean.length < 4 || clean.length > 16) {
      setCodeMsg(null);
      setCodeErr('Informe um código numérico entre 4 e 16 dígitos.');
      return;
    }
    setSavingCode(true);
    setCodeMsg(null);
    setCodeErr(null);
    try {
      const res = await api.updateSettings(clean);
      setDownloaderCode(res.downloader_code);
      setCodeMsg(`Código do Downloader atualizado para ${res.downloader_code}.`);
    } catch (err: any) {
      setCodeErr(err?.message || 'Erro ao atualizar código do Downloader');
    } finally {
      setSavingCode(false);
    }
  };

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
        <h1 className="text-lg sm:text-xl font-bold text-white">Fontes & Configurações</h1>
        <p className="text-xs text-slate-400">
          Gerencie o código público do app Downloader e as URLs entregues de forma cifrada após validação do PIN.
        </p>
      </div>

      <form onSubmit={handleSaveCode} className="rounded-2xl border border-white/10 bg-[#0D1320] p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Download className="h-4 w-4 text-amber-400" /> Código do Downloader (Android TV / Fire TV)
            </h2>
            <p className="text-[11px] text-slate-400 mt-1">
              Exibido na página pública enb1one.github.io/btv/app e no BarukTV-Instalador.exe sem expor o link da API.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingCode}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#070A10] font-bold px-4 py-2.5 min-h-[42px] text-xs cursor-pointer w-full sm:w-auto shrink-0"
          >
            <Save className="h-3.5 w-3.5" /> {savingCode ? 'Salvando...' : 'Salvar Código'}
          </button>
        </div>

        <div className="max-w-xs">
          <label className="block text-[11px] text-slate-400 mb-1">Número do Downloader (somente dígitos)</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={16}
            value={downloaderCode}
            onChange={(e) => setDownloaderCode(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="2146919"
            className="w-full min-h-[46px] rounded-xl border border-white/10 bg-[#070A10] px-4 py-2 text-lg font-mono font-bold tracking-widest text-amber-400 focus:border-amber-400 focus:outline-none"
          />
        </div>

        {codeMsg && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">{codeMsg}</div>}
        {codeErr && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{codeErr}</div>}
      </form>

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
