import { Activity, Droplets, Flame, Scale } from 'lucide-react';
import type { HealthMetrics } from '../types';

const bmiColor: Record<HealthMetrics['bmiCategory'], string> = {
  Underweight: 'text-blue-500 dark:text-blue-400',
  Normal: 'text-emerald-500 dark:text-emerald-400',
  Overweight: 'text-amber-500 dark:text-amber-400',
  Obese: 'text-rose-500 dark:text-rose-400',
};

function Stat({ icon: Icon, label, value, unit, sub }: { icon: typeof Scale; label: string; value: string | number; unit?: string; sub?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <div className="text-2xl font-extrabold leading-none">
        {value} {unit && <span className="text-xs font-medium text-slate-400">{unit}</span>}
      </div>
      {sub && <div className="mt-1 text-xs font-semibold">{sub}</div>}
    </div>
  );
}

export default function MetricsCard({ metrics }: { metrics: HealthMetrics }) {
  const { macros } = metrics;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold">
        <Activity className="h-5 w-5 text-emerald-500" /> Health Metrics
      </h2>
      <div className="grid grid-cols-2 gap-3">
        <Stat
          icon={Scale}
          label="BMI"
          value={metrics.bmi.toFixed(1)}
          sub={<span className={bmiColor[metrics.bmiCategory]}>{metrics.bmiCategory}</span>}
        />
        <Stat icon={Flame} label="BMR" value={metrics.bmr} unit="kcal" sub={<span className="text-slate-400">at rest</span>} />
        <Stat icon={Activity} label="TDEE" value={metrics.tdee} unit="kcal" sub={<span className="text-slate-400">maintenance</span>} />
        <Stat icon={Droplets} label="Water" value={(metrics.waterTargetMl / 1000).toFixed(2)} unit="L/day" sub={<span className="text-slate-400">minimum</span>} />
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="mb-3 flex items-end justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Daily Target</div>
            <div className="text-3xl font-extrabold leading-none">
              {metrics.targetCalories} <span className="text-sm font-medium text-slate-400">kcal</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 text-center text-sm font-bold">
          <div className="text-indigo-600 dark:text-indigo-400">Protein<div className="text-lg">{macros.protein}g</div></div>
          <div className="text-emerald-600 dark:text-emerald-400">Carbs<div className="text-lg">{macros.carbs}g</div></div>
          <div className="text-amber-600 dark:text-amber-400">Fat<div className="text-lg">{macros.fat}g</div></div>
        </div>
      </div>
    </section>
  );
}

