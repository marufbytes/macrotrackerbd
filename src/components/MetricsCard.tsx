import { useState } from 'react';
import { Activity, Droplets, Flame, Scale } from 'lucide-react';
import type { HealthMetrics, UserProfile } from '../types';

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

interface Props {
  metrics: HealthMetrics;
  profile: UserProfile;
  onChange: (patch: Partial<UserProfile>) => void;
}

const targetInput =
  'w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm font-semibold focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900';

export default function MetricsCard({ metrics, profile, onChange }: Props) {
  const { macros } = metrics;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ calories: '', protein: '', carbs: '', fat: '' });
  const isCustom = [profile.customCalories, profile.customProtein, profile.customCarbs, profile.customFat].some(
    (v) => v != null,
  );

  const startEdit = () => {
    setDraft({
      calories: String(metrics.targetCalories),
      protein: String(macros.protein),
      carbs: String(macros.carbs),
      fat: String(macros.fat),
    });
    setEditing(true);
  };

  const save = () => {
    const toNum = (s: string) => Math.max(0, Math.round(Number(s) || 0));
    const calories = toNum(draft.calories);
    if (calories <= 0) return;
    onChange({
      customCalories: calories,
      customProtein: toNum(draft.protein),
      customCarbs: toNum(draft.carbs),
      customFat: toNum(draft.fat),
    });
    setEditing(false);
  };

  const resetToAuto = () => {
    onChange({ customCalories: null, customProtein: null, customCarbs: null, customFat: null });
    setEditing(false);
  };

  const fields = [
    { key: 'calories', label: 'kcal' },
    { key: 'protein', label: 'Protein (g)' },
    { key: 'carbs', label: 'Carbs (g)' },
    { key: 'fat', label: 'Fat (g)' },
  ] as const;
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
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Daily Target {isCustom && <span className="font-semibold text-indigo-500">(custom)</span>}
            </div>
            <div className="text-3xl font-extrabold leading-none">
              {metrics.targetCalories} <span className="text-sm font-medium text-slate-400">kcal</span>
            </div>
          </div>
          {!editing && (
            <button
              onClick={startEdit}
              className="rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Edit
            </button>
          )}
        </div>
        {editing ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {fields.map((f) => (
                <label key={f.key} className="text-xs text-slate-500 dark:text-slate-400">
                  {f.label}
                  <input
                    type="number"
                    min={0}
                    value={draft[f.key]}
                    onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                    className={targetInput}
                  />
                </label>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={save} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500">
                Save
              </button>
              <button
                onClick={() => setEditing(false)}
                className="rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              {isCustom && (
                <button onClick={resetToAuto} className="ml-auto text-xs font-semibold text-rose-500 hover:underline">
                  Reset to Auto
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 text-center text-sm font-bold">
            <div className="text-indigo-600 dark:text-indigo-400">Protein<div className="text-lg">{macros.protein}g</div></div>
            <div className="text-emerald-600 dark:text-emerald-400">Carbs<div className="text-lg">{macros.carbs}g</div></div>
            <div className="text-amber-600 dark:text-amber-400">Fat<div className="text-lg">{macros.fat}g</div></div>
          </div>
        )}
      </div>
    </section>
  );
}

