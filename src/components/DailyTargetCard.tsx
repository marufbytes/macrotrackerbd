import { useState } from 'react';
import { Target } from 'lucide-react';
import type { HealthMetrics, UserProfile } from '../types';

interface Props {
  metrics: HealthMetrics;
  profile: UserProfile;
  onChange: (patch: Partial<UserProfile>) => void;
}

const fields = [
  { key: 'calories', label: 'Calories (kcal)' },
  { key: 'protein', label: 'Protein (g)' },
  { key: 'carbs', label: 'Carbs (g)' },
  { key: 'fat', label: 'Fat (g)' },
] as const;

const input = 'w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm font-semibold focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900';

export default function DailyTargetCard({ metrics, profile, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ calories: '', protein: '', carbs: '', fat: '' });
  const isCustom = [profile.customCalories, profile.customProtein, profile.customCarbs, profile.customFat].some((v) => v != null);

  const startEdit = () => {
    setDraft({
      calories: String(metrics.targetCalories),
      protein: String(metrics.macros.protein),
      carbs: String(metrics.macros.carbs),
      fat: String(metrics.macros.fat),
    });
    setEditing(true);
  };

  const save = () => {
    const toNum = (s: string) => Math.max(0, Math.round(Number(s) || 0));
    const calories = toNum(draft.calories);
    if (calories <= 0) return;
    onChange({ customCalories: calories, customProtein: toNum(draft.protein), customCarbs: toNum(draft.carbs), customFat: toNum(draft.fat) });
    setEditing(false);
  };

  const changeField = (key: keyof typeof draft, value: string) => {
    setDraft((current) => {
      const next = { ...current, [key]: value };
      if (key === 'calories') {
        const oldKcal = Number(current.calories) || 0;
        const ratio = oldKcal > 0 ? Number(value) / oldKcal : 1;
        const macros = ['protein', 'carbs', 'fat'] as const;
        const existing = macros.map((m) => Number(current[m]) || 0);
        const sum = existing[0] * 4 + existing[1] * 4 + existing[2] * 9;
        const proportions = sum > 0 ? [existing[0] * 4 / sum, existing[1] * 4 / sum, existing[2] * 9 / sum] : [0.3, 0.45, 0.25];
        next.protein = String(Math.round((Number(value) * proportions[0]) / 4));
        next.carbs = String(Math.round((Number(value) * proportions[1]) / 4));
        next.fat = String(Math.round((Number(value) * proportions[2]) / 9));
        if (!Number.isFinite(ratio)) next.protein = current.protein;
      } else {
        next.calories = String(Math.round((Number(next.protein) || 0) * 4 + (Number(next.carbs) || 0) * 4 + (Number(next.fat) || 0) * 9));
      }
      return next;
    });
  };

  const resetToAuto = () => {
    onChange({ customCalories: null, customProtein: null, customCarbs: null, customFat: null });
    setEditing(false);
  };

  return (
    <section className="h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold"><Target className="h-5 w-5 text-indigo-500" /> Daily Target</h2>
        {!editing && <button onClick={startEdit} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">Edit</button>}
      </div>
      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="text-xs text-slate-500 dark:text-slate-400">Daily calories {isCustom && <span className="font-semibold text-indigo-500">(custom)</span>}</div>
        <div className="text-3xl font-extrabold leading-none">{metrics.targetCalories} <span className="text-sm font-medium text-slate-400">kcal</span></div>
      </div>
      {editing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {fields.map((f) => <label key={f.key} className="text-xs text-slate-500 dark:text-slate-400">{f.label}<input type="number" min={0} value={draft[f.key]} onChange={(e) => changeField(f.key, e.target.value)} className={input} /></label>)}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={save} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500">Save</button>
            <button onClick={() => setEditing(false)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">Cancel</button>
            {isCustom && <button onClick={resetToAuto} className="ml-auto text-xs font-semibold text-rose-500 hover:underline">Reset to Auto</button>}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 text-center text-sm font-bold">
          <div className="text-indigo-600 dark:text-indigo-400">Protein<div className="text-lg">{metrics.macros.protein}g</div></div>
          <div className="text-emerald-600 dark:text-emerald-400">Carbs<div className="text-lg">{metrics.macros.carbs}g</div></div>
          <div className="text-amber-600 dark:text-amber-400">Fat<div className="text-lg">{metrics.macros.fat}g</div></div>
        </div>
      )}
    </section>
  );
}
