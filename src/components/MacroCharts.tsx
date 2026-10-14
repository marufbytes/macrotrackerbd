import { Activity, PieChart as PieIcon } from 'lucide-react';
import { Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { MacroTargets, Totals } from '../types';

interface Props {
  totals: Totals;
  targetCalories: number;
  targets: MacroTargets;
  mealCalories: { name: string; calories: number }[];
  isDark: boolean;
}

const COLORS = { protein: '#6366f1', carbs: '#10b981', fat: '#f59e0b' };

const card =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';
const title =
  'mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400';

export default function MacroCharts({ totals, targetCalories, targets, mealCalories, isDark }: Props) {
  const tooltipStyle = {
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
    borderRadius: 8,
    color: isDark ? '#f8fafc' : '#0f172a',
  };
  const tick = { fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' };

  const macroData = [
    { name: 'Protein', value: Math.round(totals.protein), fill: COLORS.protein },
    { name: 'Carbs', value: Math.round(totals.carbs), fill: COLORS.carbs },
    { name: 'Fat', value: Math.round(totals.fat), fill: COLORS.fat },
  ];
  const hasMacros = macroData.some((m) => m.value > 0);

  const remaining = Math.max(0, targetCalories - totals.calories);
  const over = totals.calories > targetCalories;
  const calorieData = [
    { name: 'Eaten', value: Math.min(totals.calories, targetCalories) || 0.0001 },
    { name: 'Left', value: remaining },
  ];

  const bars = [
    { label: 'Protein', val: totals.protein, target: targets.protein, color: 'bg-indigo-500' },
    { label: 'Carbs', val: totals.carbs, target: targets.carbs, color: 'bg-emerald-500' },
    { label: 'Fat', val: totals.fat, target: targets.fat, color: 'bg-amber-500' },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {/* Calorie progress */}
      <div className={card}>
        <h3 className={title}>
          <Activity className="h-4 w-4" /> Calorie Progress
        </h3>
        <div className="relative h-44">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={calorieData}
                dataKey="value"
                innerRadius="68%"
                outerRadius="90%"
                startAngle={90}
                endAngle={-270}
                stroke="none"
              >
                <Cell fill={over ? '#f43f5e' : '#6366f1'} />
                <Cell fill={isDark ? '#1e293b' : '#e2e8f0'} />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-3xl font-extrabold leading-none">{Math.round(totals.calories)}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">of {targetCalories} kcal</div>
          </div>
        </div>
        <p className={`mt-2 text-center text-xs font-semibold ${over ? 'text-rose-500' : 'text-slate-500 dark:text-slate-400'}`}>
          {over ? `${Math.round(totals.calories - targetCalories)} kcal over target` : `${Math.round(remaining)} kcal left`}
        </p>
      </div>

      {/* Macro breakdown */}
      <div className={card}>
        <h3 className={title}>
          <PieIcon className="h-4 w-4" /> Macro Breakdown
        </h3>
        {hasMacros ? (
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={macroData} dataKey="value" nameKey="name" innerRadius="45%" outerRadius="70%" stroke="none">
                  {macroData.map((m) => (
                    <Cell key={m.name} fill={m.fill} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v} g`} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-44 items-center justify-center text-sm text-slate-400">No foods logged yet.</div>
        )}
        <div className="mt-2 space-y-1.5">
          {bars.map((b) => (
            <div key={b.label}>
              <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>{b.label}</span>
                <span>
                  {Math.round(b.val)} / {b.target} g
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full ${b.color} transition-all duration-500`}
                  style={{ width: `${Math.min(100, b.target ? (b.val / b.target) * 100 : 0)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Calories by meal */}
      <div className={`${card} md:col-span-2 xl:col-span-1`}>
        <h3 className={title}>
          <Activity className="h-4 w-4" /> Calories by Meal
        </h3>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={mealCalories}>
              <XAxis dataKey="name" tick={tick} axisLine={false} tickLine={false} />
              <YAxis tick={tick} axisLine={false} tickLine={false} width={36} />
              <Tooltip cursor={{ fill: isDark ? '#334155' : '#f1f5f9' }} contentStyle={tooltipStyle} formatter={(v) => `${v} kcal`} />
              <Bar dataKey="calories" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}

