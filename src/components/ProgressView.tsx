import { useEffect, useMemo, useState } from 'react';
import { Activity, Download, LogIn, Printer, Scale, PieChart as PieIcon } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { ProgressData } from '../services/api';
import type { MacroTargets } from '../types';
import AiInsights from './AiInsights';
import type { ReportProfile } from '../utils/pdfReport';
import { create30DayRows, downloadProgressCsv } from '../utils/progressExport';

interface Props {
  loggedIn: boolean;
  isDark: boolean;
  targetCalories: number;
  macroTargets: MacroTargets;
  report: ReportProfile;
  onLoginClick: () => void;
  demoData?: ProgressData | null;
  refreshKey?: number;
}

const card =
  'rounded-2xl border border-[#D5E0DB] bg-white p-5 shadow-[0_2px_10px_rgba(15,31,28,0.05)] dark:border-[#223139] dark:bg-[#131C21]';
const title =
  'mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#4A5D57] dark:text-slate-400';

const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const shortDate = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;

/** Last 30 calendar days ending today, oldest first. */
const last30Keys = (): string[] =>
  Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (29 - i));
    return keyOf(d);
  });

export default function ProgressView({ loggedIn, isDark, targetCalories, macroTargets, report, onLoginClick, demoData = null, refreshKey = 0 }: Props) {
  const [exportError, setExportError] = useState('');
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (demoData) {
      setData(demoData);
      setLoading(false);
      setError('');
      return;
    }
    if (!loggedIn) {
      setData(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .getProgress()
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Failed to load progress'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [loggedIn, demoData, refreshKey]);

  const tooltipStyle = {
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
    borderRadius: 8,
    color: isDark ? '#f8fafc' : '#0f172a',
  };
  const tick = { fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' };
  const grid = isDark ? '#1e293b' : '#e2e8f0';
  const targetLineColor = isDark ? '#94A3B8' : '#64748B';

  const calorieData = useMemo(() => {
    const byDate = new Map((data?.daily ?? []).map((d) => [d.date, d.calories]));
    return last30Keys().map((date) => ({ date, label: shortDate(date), calories: byDate.get(date) ?? 0, target: targetCalories }));
  }, [data, targetCalories]);
  const maxLoggedCalories = Math.max(0, ...calorieData.map((d) => d.calories));
  const calorieDomainMax = Math.max(1, Math.ceil(Math.max(maxLoggedCalories, targetCalories) * 1.15));

  const paddedDomain = (values: number[], pad: number): [number, number] => {
    if (!values.length) return [0, 1];
    return [Math.floor(Math.min(...values) - pad), Math.ceil(Math.max(...values) + pad)];
  };

  const trendData = useMemo(() => {
    const windowKeys = last30Keys();
    const windowStart = windowKeys[0];
    const today = windowKeys[windowKeys.length - 1];
    const weightByDate = new Map<string, number>();
    const activeDates = new Set<string>();

    for (const w of data?.weights ?? []) {
      if (w.weightKg > 0) {
        weightByDate.set(w.date, w.weightKg);
        if (w.date >= windowStart && w.date <= today) activeDates.add(w.date);
      }
    }
    for (const d of data?.daily ?? []) {
      if ((d.calories > 0 || d.waterMl > 0) && d.date >= windowStart && d.date <= today) {
        activeDates.add(d.date);
      }
    }
    if (report.weightKg > 0) activeDates.add(today);

    const sortedDates = Array.from(activeDates).sort((a, b) => a.localeCompare(b));
    const heightM = report.heightCm > 0 ? report.heightCm / 100 : 0;
    let lastKnown: number | null = null;
    const rows: { date: string; label: string; weight: number; bmi: number; bmr: number }[] = [];

    for (const date of sortedDates) {
      if (weightByDate.has(date)) lastKnown = weightByDate.get(date)!;
      const w = lastKnown ?? (report.weightKg > 0 ? report.weightKg : null);
      if (!w || w <= 0) continue;
      const weight = Math.round(w * 10) / 10;
      const bmi = heightM > 0 ? Math.round((w / (heightM * heightM)) * 10) / 10 : 0;
      const bmr = Math.round(10 * w + 6.25 * report.heightCm - 5 * report.age + (report.gender === 'female' ? -161 : 5));
      rows.push({ date, label: shortDate(date), weight, bmi, bmr });
    }
    return rows;
  }, [data, report.weightKg, report.heightCm, report.age, report.gender]);

  const weightDomain = useMemo(() => paddedDomain(trendData.map((d) => d.weight), 1), [trendData]);
  const bmiDomain = useMemo(() => paddedDomain(trendData.map((d) => d.bmi), 1), [trendData]);
  const bmrDomain = useMemo(() => paddedDomain(trendData.map((d) => d.bmr), 50), [trendData]);

  const macroAvg = useMemo(() => {
    const logged = (data?.daily ?? []).filter((d) => d.calories > 0);
    const avg = (rows: typeof logged, k: 'protein' | 'carbs' | 'fat') =>
      rows.length ? Math.round(rows.reduce((s, r) => s + r[k], 0) / rows.length) : 0;
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    const week = logged.filter((d) => d.date >= keyOf(weekStart));
    return {
      loggedDays: logged.length,
      rows: [
        { name: 'Protein', week: avg(week, 'protein'), month: avg(logged, 'protein'), target: macroTargets.protein },
        { name: 'Carbs', week: avg(week, 'carbs'), month: avg(logged, 'carbs'), target: macroTargets.carbs },
        { name: 'Fat', week: avg(week, 'fat'), month: avg(logged, 'fat'), target: macroTargets.fat },
      ],
    };
  }, [data, macroTargets]);
  const reportRows = useMemo(() => data ? create30DayRows(data, targetCalories) : [], [data, targetCalories]);

  if (!loggedIn) {
    return (
      <div className={`${card} flex flex-col items-center gap-3 py-12 text-center`}>
        <Activity className="h-8 w-8 text-[#059669] dark:text-emerald-400" />
        <p className="text-sm font-semibold">Log in to track your progress over time.</p>
        <p className="max-w-sm text-xs text-[#4A5D57] dark:text-slate-400">
          Progress charts use your saved daily logs and weight history, which are only stored for logged-in accounts.
        </p>
        <button
          onClick={onLoginClick}
          className="flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#047857]"
        >
          <LogIn className="h-4 w-4" /> Log In / Sign Up
        </button>
      </div>
    );
  }

  if (loading && !data) {
    return <div className={`${card} py-12 text-center text-sm text-slate-400`}>Loading progress...</div>;
  }
  if (error) {
    return (
      <div className={`${card} py-12 text-center text-sm font-semibold text-rose-500`}>{error}</div>
    );
  }

  return (
    <div>
    <div className="space-y-6 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">30-Day Progress Report</h2>
        {exportError && <span className="text-xs font-semibold text-rose-500">{exportError}</span>}
        <div className="flex flex-wrap items-center gap-2"><span className="mr-1 text-xs font-semibold text-[#4A5D57] dark:text-slate-400">Export Report</span><button disabled={!data} onClick={() => { if (!data) return; setExportError(''); try { downloadProgressCsv(reportRows); } catch { setExportError('Could not download the CSV.'); } }} className="flex items-center gap-1.5 rounded-xl border border-[#D5E0DB] bg-white px-3 py-2 text-xs font-semibold text-[#0F1F1C] transition hover:bg-[#F4F8F6] disabled:opacity-50 dark:border-[#223139] dark:bg-[#131C21] dark:text-slate-200 dark:hover:bg-[#1A262D]"><Download className="h-4 w-4 text-[#059669] dark:text-emerald-400"/>Download CSV</button><button disabled={!data} onClick={() => window.print()} className="flex items-center gap-1.5 rounded-xl bg-[#059669] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#047857] disabled:opacity-50"><Printer className="h-4 w-4"/>Print / Save PDF</button></div>
      </div>
      <div className={card}>
        <h3 className={title}>
          <Activity className="h-4 w-4" /> Daily Calories vs Target (30 days)
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={calorieData}>
              <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} interval={4} />
              <YAxis domain={[0, calorieDomainMax]} tick={tick} axisLine={false} tickLine={false} width={48} />
              <Tooltip
                shared
                cursor={{ fill: isDark ? '#334155' : '#f1f5f9' }}
                contentStyle={tooltipStyle}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const consumed = Number(payload[0]?.value ?? 0);
                  const over = consumed > targetCalories;
                  return (
                    <div className="rounded-lg border px-3 py-2 text-xs shadow-lg" style={tooltipStyle}>
                      <p className="mb-1 font-semibold">{label}</p>
                      <p className="font-semibold" style={{ color: over ? '#F59E0B' : '#10B981' }}>
                        Consumed: {consumed} kcal
                      </p>
                      <p style={{ color: targetLineColor }}>Target: {targetCalories} kcal</p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="calories" name="Consumed" radius={[4, 4, 0, 0]}>
                {calorieData.map((entry) => (
                  <Cell key={entry.date} fill={entry.calories > entry.target ? '#F59E0B' : '#10B981'} />
                ))}
              </Bar>
              <ReferenceLine
                y={targetCalories}
                stroke={targetLineColor}
                strokeDasharray="5 4"
                label={{ value: `Target ${targetCalories} kcal`, fill: targetLineColor, fontSize: 11, fontWeight: 600, position: 'insideTopRight' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-5 text-xs font-semibold text-[#4A5D57] dark:text-slate-300">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: '#10B981' }} /> Within Target
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: '#F59E0B' }} /> Over Target
          </span>
          <span className="flex items-center gap-2">
            <span className="w-6 border-t-2 border-dashed" style={{ borderColor: targetLineColor }} /> Target
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className={card}>
          <h3 className={title}><Activity className="h-4 w-4" /> BMI Trend</h3>
          {trendData.length >= 2 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} />
                  <YAxis tick={tick} axisLine={false} tickLine={false} width={40} domain={bmiDomain} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ''} formatter={(v) => [String(v), 'BMI']} />
                  <Line type="monotone" dataKey="bmi" name="BMI" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="flex h-60 items-center justify-center text-sm text-slate-400">Log meals on at least two days to see your BMI trend.</div>}
        </div>
        <div className={card}>
          <h3 className={title}><Activity className="h-4 w-4" /> BMR Trend</h3>
          {trendData.length >= 2 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} />
                  <YAxis tick={tick} axisLine={false} tickLine={false} width={48} domain={bmrDomain} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ''} formatter={(v) => [`${v} kcal/day`, 'BMR']} />
                  <Line type="monotone" dataKey="bmr" name="BMR" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="flex h-60 items-center justify-center text-sm text-slate-400">Log meals on at least two days to see your BMR trend.</div>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className={card}>
          <h3 className={title}>
            <Scale className="h-4 w-4" /> Weight Trend
          </h3>
          {trendData.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={tick}
                    axisLine={false}
                    tickLine={false}
                    width={40}
                    domain={weightDomain}
                    tickFormatter={(v) => String(Math.round(Number(v)))}
                  />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ''} formatter={(v) => [`${v} kg`, 'Weight']} />
                  <Line type="monotone" dataKey="weight" name="Weight" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-60 items-center justify-center text-sm text-slate-400">
              No weight entries yet. Update your profile weight to start tracking.
            </div>
          )}
        </div>

        <div className={card}>
          <h3 className={title}>
            <PieIcon className="h-4 w-4" /> Average Macros (grams/day)
          </h3>
          {macroAvg.loggedDays > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={macroAvg.rows}>
                  <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={tick} axisLine={false} tickLine={false} />
                  <YAxis tick={tick} axisLine={false} tickLine={false} width={36} />
                  <Tooltip
                    cursor={{ fill: isDark ? '#334155' : '#f1f5f9' }}
                    contentStyle={tooltipStyle}
                    formatter={(v) => `${v} g`}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="week" name="7-day avg" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="month" name="30-day avg" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="target" name="Target" fill={isDark ? '#475569' : '#cbd5e1'} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-60 items-center justify-center text-sm text-slate-400">No meals logged yet.</div>
          )}
          <p className="mt-2 text-center text-[11px] text-[#4A5D57] dark:text-slate-400">
            Averages cover days with logged meals ({macroAvg.loggedDays} in the last 30 days).
          </p>
        </div>
      </div>

      <AiInsights targetCalories={targetCalories} macroTargets={macroTargets} today={keyOf(new Date())} />
    </div>
    <section className="print-only hidden bg-white p-6 text-slate-900">
      <div className="border-b-2 border-emerald-500 pb-4"><p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-600">MacroTracker BD</p><h1 className="mt-1 text-2xl font-extrabold">30-Day Diet &amp; Progress Report</h1><p className="mt-1 text-sm text-slate-500">{report.name || 'Guest'} · {reportRows[0]?.date} to {reportRows[reportRows.length - 1]?.date}</p></div>
      <div className="my-4 grid grid-cols-5 gap-3">{[{ label: 'BMI', value: report.bmi.toFixed(1) }, { label: 'BMR', value: `${report.bmr} kcal/day` }, { label: 'TDEE', value: `${report.tdee} kcal/day` }, { label: 'Goal', value: report.goal }, { label: 'Daily Target', value: `${report.targetCalories} kcal` }].map((metric) => <div key={metric.label} className="rounded border border-slate-200 p-2"><p className="text-[9px] font-bold uppercase text-slate-500">{metric.label}</p><p className="mt-1 text-sm font-bold">{metric.value}</p></div>)}</div>
      <table className="w-full border-collapse text-[9px]"><thead><tr className="bg-slate-100">{['Date', 'Calories kcal', 'Target kcal', 'Protein g', 'Carbs g', 'Fat g', 'Water L', 'Weight kg'].map((heading) => <th key={heading} className="border border-slate-300 px-2 py-1.5 text-left">{heading}</th>)}</tr></thead><tbody>{reportRows.map((row) => <tr key={row.date}>{[row.date, row.calories, row.target, row.protein, row.carbs, row.fat, row.waterLiters.toFixed(2), row.weightKg ?? '—'].map((value, index) => <td key={index} className="border border-slate-300 px-2 py-1">{value}</td>)}</tr>)}</tbody></table>
      <p className="mt-3 text-[9px] text-slate-500">Generated by MacroTracker BD · Nutrition figures are estimates based on logged meals.</p>
    </section>
    </div>
  );
}
