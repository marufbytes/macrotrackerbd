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

const input =
  'w-full rounded-lg border border-[#DCE7E2] bg-[#F4F8F6] px-2 py-1.5 text-sm font-semibold text-[#0F1F1C] focus:border-[#059669] focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100 dark:focus:border-emerald-500';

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
    <section className="h-full rounded-2xl border border-[#D5E0DB] bg-white p-5 shadow-[0_2px_10px_rgba(15,31,28,0.05)] dark:border-[#223139] dark:bg-[#131C21]">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold"><Target className="h-5 w-5 text-[#059669] dark:text-emerald-400" /> Daily Target</h2>
        {!editing && <button onClick={startEdit} className="rounded-lg border border-[#DCE7E2] bg-[#F4F8F6] px-3 py-1.5 text-xs font-semibold text-[#4A5D57] transition hover:bg-[#E2EBE7] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]">Edit</button>}
      </div>
      <div className="mb-4 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 dark:border-emerald-500/25 dark:bg-emerald-500/10">
        <div className="text-xs font-semibold text-[#065F46] dark:text-emerald-300">Daily calories {isCustom && <span className="font-semibold text-[#059669] dark:text-emerald-400">(custom)</span>}</div>
        <div className="text-3xl font-extrabold leading-none text-[#0F1F1C] dark:text-slate-100">{metrics.targetCalories} <span className="text-sm font-medium text-[#065F46]/70 dark:text-emerald-300/70">kcal</span></div>
      </div>
      {editing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {fields.map((f) => <label key={f.key} className="text-xs text-[#4A5D57] dark:text-slate-400">{f.label}<input type="number" min={0} value={draft[f.key]} onChange={(e) => changeField(f.key, e.target.value)} className={input} /></label>)}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={save} className="rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#047857]">Save</button>
            <button onClick={() => setEditing(false)} className="rounded-lg border border-[#DCE7E2] bg-[#F4F8F6] px-3 py-1.5 text-xs font-semibold text-[#4A5D57] transition hover:bg-[#E2EBE7] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]">Cancel</button>
            {isCustom && <button onClick={resetToAuto} className="ml-auto text-xs font-semibold text-rose-500 hover:underline">Reset to Auto</button>}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 text-center text-sm font-bold">
          <div className="text-teal-700 dark:text-teal-400">Protein<div className="text-lg">{metrics.macros.protein}g</div></div>
          <div className="text-emerald-600 dark:text-emerald-400">Carbs<div className="text-lg">{metrics.macros.carbs}g</div></div>
          <div className="text-amber-600 dark:text-amber-400">Fat<div className="text-lg">{metrics.macros.fat}g</div></div>
        </div>
      )}
    </section>
  );
}
