import { Activity, Droplets, Flame, Scale } from 'lucide-react';
import type { HealthMetrics } from '../types';

const bmiColor: Record<HealthMetrics['bmiCategory'], string> = {
  Underweight: 'text-teal-600 dark:text-teal-400',
  Normal: 'text-emerald-600 dark:text-emerald-400',
  Overweight: 'text-amber-600 dark:text-amber-400',
  Obese: 'text-rose-600 dark:text-rose-400',
};

function Stat({ icon: Icon, label, value, unit, sub }: {
  icon: typeof Scale;
  label: string;
  value: string | number;
  unit?: string;
  sub?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] p-3 dark:border-[#1F2D35] dark:bg-[#0E1519]">
      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#4A5D57] dark:text-slate-400">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <div className="text-2xl font-extrabold leading-none">
        {value} {unit && <span className="text-xs font-medium text-[#647871] dark:text-slate-400">{unit}</span>}
      </div>
      {sub && <div className="mt-1 text-xs font-semibold">{sub}</div>}
    </div>
  );
}

export default function MetricsCard({ metrics }: { metrics: HealthMetrics }) {
  return (
    <section className="h-full rounded-2xl border border-[#D5E0DB] bg-white p-5 shadow-[0_2px_10px_rgba(15,31,28,0.05)] dark:border-[#223139] dark:bg-[#131C21]">
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold">
        <Activity className="h-5 w-5 text-[#059669] dark:text-emerald-400" /> Health Metrics
      </h2>
      <div className="grid grid-cols-2 gap-3">
        <Stat icon={Scale} label="BMI" value={metrics.bmi.toFixed(1)} sub={<span className={bmiColor[metrics.bmiCategory]}>{metrics.bmiCategory}</span>} />
        <Stat icon={Flame} label="BMR" value={metrics.bmr} unit="kcal" sub={<span className="text-[#4A5D57] dark:text-slate-400">at rest</span>} />
        <Stat icon={Activity} label="TDEE" value={metrics.tdee} unit="kcal" sub={<span className="text-[#4A5D57] dark:text-slate-400">maintenance</span>} />
        <Stat icon={Droplets} label="Water" value={(metrics.waterTargetMl / 1000).toFixed(2)} unit="L/day" sub={<span className="text-[#4A5D57] dark:text-slate-400">minimum</span>} />
      </div>
    </section>
  );
}
