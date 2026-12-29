import { useState } from 'react';
import { Droplets, Minus, Plus, RotateCcw } from 'lucide-react';

interface Props {
  waterMl: number;
  targetMl: number;
  onAdd: (ml: number) => void;
  onReset: () => void;
  isCustom: boolean;
  onSaveTarget: (target: number | null) => void;
}

export default function WaterTracker({ waterMl, targetMl, onAdd, onReset, isCustom, onSaveTarget }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(targetMl / 1000));
  const pct = targetMl > 0 ? Math.min(100, (waterMl / targetMl) * 100) : 0;
  return (
    <section className="rounded-2xl border border-[#D5E0DB] bg-white p-5 shadow-[0_2px_10px_rgba(15,31,28,0.05)] dark:border-[#223139] dark:bg-[#131C21]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold"><Droplets className="h-5 w-5 text-[#059669] dark:text-emerald-400" /> Water Intake</h2>
        {!editing && <button onClick={() => { setDraft(String(targetMl / 1000)); setEditing(true); }} className="rounded-lg border border-[#DCE7E2] bg-[#F4F8F6] px-3 py-1.5 text-xs font-semibold text-[#4A5D57] transition hover:bg-[#E2EBE7] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]">Edit</button>}
      </div>
      {editing && <div className="mb-3 flex flex-wrap items-end gap-2"><label className="text-xs font-semibold text-[#4A5D57] dark:text-slate-400">Daily goal (liters)<input type="number" min={0.5} max={20} step={0.1} value={draft} onChange={(e) => setDraft(e.target.value)} className="mt-1 block w-32 rounded-lg border border-[#DCE7E2] bg-[#F4F8F6] px-2 py-1.5 text-sm text-[#0F1F1C] focus:border-[#059669] focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100 dark:focus:border-emerald-500" /></label><button onClick={() => { const n = Number(draft); if (n > 0 && n <= 20) { onSaveTarget(Math.round(n * 1000)); setEditing(false); } }} className="rounded-lg bg-[#059669] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#047857]">Save</button><button onClick={() => setEditing(false)} className="rounded-lg border border-[#DCE7E2] bg-[#F4F8F6] px-3 py-2 text-xs font-semibold text-[#4A5D57] transition hover:bg-[#E2EBE7] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]">Cancel</button>{isCustom && <button onClick={() => { onSaveTarget(null); setEditing(false); }} className="rounded-lg px-2 py-2 text-xs font-semibold text-rose-500 hover:underline">Reset to Auto</button>}</div>}
      <div className="mb-2 flex items-end justify-between">
        <div className="text-3xl font-extrabold leading-none">
          {(waterMl / 1000).toFixed(2)} <span className="text-sm font-medium text-[#647871] dark:text-slate-400">L</span>
        </div>
        <div className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#065F46] dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300">
          Goal {(targetMl / 1000).toFixed(2)} L ({Math.round(pct)}%)
        </div>
      </div>
      <div className="mb-4 h-3 overflow-hidden rounded-full border border-[#A7F3D0] bg-[#ECFDF5] dark:border-emerald-500/20 dark:bg-emerald-500/10">
        <div className="h-full rounded-full bg-[#059669] transition-all duration-500 dark:bg-emerald-500" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid grid-cols-4 gap-2">
        <button
          onClick={() => onAdd(-250)}
          aria-label="Remove 250 ml"
          className="flex items-center justify-center rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] py-2 text-xs font-bold text-[#4A5D57] transition hover:bg-[#E2EBE7] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]"
        >
          <Minus className="h-4 w-4" />
        </button>
        {[250, 500].map((ml) => (
          <button
            key={ml}
            onClick={() => onAdd(ml)}
            className="flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" /> {ml} ml
          </button>
        ))}
        <button
          onClick={onReset}
          aria-label="Reset water"
          className="flex items-center justify-center gap-1 rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] py-2 text-xs font-bold text-[#4A5D57] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>
    </section>
  );
}

