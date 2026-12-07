import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertTriangle, CheckCircle2, KeyRound, RefreshCw, Smartphone, Users } from 'lucide-react';
import { api, OverviewMetrics } from '../lib/api';

const PLATFORM_NAMES: Record<string, string> = {
  android_tv: 'Android TV',
  tizen: 'Samsung Tizen',
  webos: 'LG webOS',
  roku: 'Roku TV',
};

const PLATFORM_COLORS: Record<string, string> = {
  android_tv: '#38BDF8',
  tizen: '#F5B041',
  webos: '#34D399',
  roku: '#A855F7',
};

export const DashboardView: React.FC = () => {
  const [data, setData] = useState<OverviewMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.overview());
    } catch (e: any) {
      setError(e?.message || 'Falha ao carregar métricas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading && !data) {
    return <div className="p-8 text-slate-400 text-sm">Carregando métricas em tempo real...</div>;
  }

  if (error && !data) {
    return (
      <div className="p-8">
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">{error}</div>
      </div>
    );
  }

  if (!data) return null;

  const totalErrors7d = data.health_7d.reduce((acc, x) => acc + x.count, 0);
  const platformData = data.distributions.platforms.map((p) => ({
    name: PLATFORM_NAMES[p.platform] || p.platform,
    raw: p.platform,
    value: p.count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Visão Geral & Telemetria</h1>
          <p className="text-xs text-slate-400">
            Métricas consolidadas de licenciamento por PIN, base instalada e saúde dos dispositivos.
          </p>
        </div>
        <button
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0D1320] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-amber-400/50 transition cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-5 min-w-0">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>PINs Gerados</span>
            <KeyRound className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-3xl font-black text-white">{data.pins.total}</div>
          <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
            <span className="text-emerald-400 font-semibold">{data.pins.active} ativos</span>
            <span className="text-slate-500">•</span>
            <span className="text-sky-400 font-semibold">{data.pins.available} disponíveis</span>
            <span className="text-slate-500">•</span>
            <span className="text-amber-300">{data.pins.expired || 0} expirados</span>
            <span className="text-slate-500">•</span>
            <span className="text-rose-400">{data.pins.revoked} revogados</span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-5 min-w-0">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Taxa de Conversão (PINs)</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-3xl font-black text-white">{data.pins.conversion_pct}%</div>
          <div className="mt-2 text-[11px] text-slate-400">
            {data.pins.active} de {data.pins.total} PINs ativados em hardware
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-5 min-w-0">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Base Instalada Única</span>
            <Smartphone className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-3xl font-black text-white">{data.devices.total}</div>
          <div className="mt-2 flex gap-2 text-[11px]">
            <span className="text-amber-400 font-semibold">{data.devices.licensed} com PIN</span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-300">{data.devices.free} lista própria (free)</span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-5 min-w-0">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Engajamento (DAU / MAU)</span>
            <Users className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 text-3xl font-black text-white">
            {data.engagement.dau.total} <span className="text-base font-medium text-slate-400">/ {data.engagement.mau.total}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>DAU hoje ({data.engagement.dau.licensed} PIN · {data.engagement.dau.free} free)</span>
            <span className={`inline-flex items-center gap-1 ${totalErrors7d > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
              <AlertTriangle className="h-3 w-3" /> {totalErrors7d} falhas (7d)
            </span>
          </div>
        </div>
      </div>

      {/* Gráficos principais */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#0D1320] p-5 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Activity className="h-4 w-4 text-amber-400" />
                Dispositivos Ativos Diários (últimos 30 dias)
              </h2>
              <p className="text-[11px] text-slate-400">Comparativo entre aparelhos licenciados por PIN e modo gratuito</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.engagement.daily_series}>
                <defs>
                  <linearGradient id="gradLic" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F5B041" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#F5B041" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradFree" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="day" stroke="#64748B" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748B" tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B111D', borderColor: '#334155', borderRadius: 12, fontSize: 12 }}
                />
                <Area type="monotone" dataKey="licensed" name="Licenciados (PIN)" stroke="#F5B041" fill="url(#gradLic)" strokeWidth={2} />
                <Area type="monotone" dataKey="free" name="Lista Própria (Free)" stroke="#38BDF8" fill="url(#gradFree)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-5 min-w-0">
          <h2 className="text-sm font-bold text-white mb-1">Dispositivos por Plataforma</h2>
          <p className="text-[11px] text-slate-400 mb-3">Android TV, Samsung Tizen, LG webOS e Roku TV</p>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={platformData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={4}>
                  {platformData.map((entry, idx) => (
                    <Cell key={idx} fill={PLATFORM_COLORS[entry.raw] || '#94A3B8'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0B111D', borderColor: '#334155', borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {platformData.map((p) => (
              <div key={p.raw} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: PLATFORM_COLORS[p.raw] || '#94A3B8' }} />
                  {p.name}
                </span>
                <span className="font-bold text-white">{p.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Distribuições App & Sistema */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-5 min-w-0">
          <h2 className="text-sm font-bold text-white mb-3">Distribuição por Versão do App</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.distributions.app_versions} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis type="number" stroke="#64748B" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="version" stroke="#94A3B8" tick={{ fontSize: 11 }} width={80} />
                <Tooltip contentStyle={{ backgroundColor: '#0B111D', borderColor: '#334155', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="count" name="Aparelhos" fill="#F5B041" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1320] p-5 min-w-0">
          <h2 className="text-sm font-bold text-white mb-3">Distribuição por Sistema / Android</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.distributions.os_versions} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis type="number" stroke="#64748B" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="os_version" stroke="#94A3B8" tick={{ fontSize: 11 }} width={100} />
                <Tooltip contentStyle={{ backgroundColor: '#0B111D', borderColor: '#334155', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="count" name="Aparelhos" fill="#38BDF8" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
