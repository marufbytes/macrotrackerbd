import { Droplets, Minus, Plus, RotateCcw } from 'lucide-react';

interface Props {
  waterMl: number;
  targetMl: number;
  onAdd: (ml: number) => void;
  onReset: () => void;
}

export default function WaterTracker({ waterMl, targetMl, onAdd, onReset }: Props) {
  const pct = Math.min(100, (waterMl / targetMl) * 100);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
        <Droplets className="h-5 w-5 text-sky-500" /> Water Intake
      </h2>
      <div className="mb-2 flex items-end justify-between">
        <div className="text-3xl font-extrabold leading-none">
          {(waterMl / 1000).toFixed(2)} <span className="text-sm font-medium text-slate-400">L</span>
        </div>
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Goal {(targetMl / 1000).toFixed(2)} L ({Math.round(pct)}%)
        </div>
      </div>
      <div className="mb-4 h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className="h-full rounded-full bg-sky-500 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid grid-cols-4 gap-2">
        <button
          onClick={() => onAdd(-250)}
          aria-label="Remove 250 ml"
          className="flex items-center justify-center rounded-xl bg-slate-100 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <Minus className="h-4 w-4" />
        </button>
        {[250, 500].map((ml) => (
          <button
            key={ml}
            onClick={() => onAdd(ml)}
            className="flex items-center justify-center gap-1 rounded-xl bg-sky-500 py-2 text-xs font-bold text-white transition hover:bg-sky-600"
          >
            <Plus className="h-3.5 w-3.5" /> {ml} ml
          </button>
        ))}
        <button
          onClick={onReset}
          aria-label="Reset water"
          className="flex items-center justify-center gap-1 rounded-xl bg-slate-100 py-2 text-xs font-bold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-rose-500/10"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>
    </section>
  );
}

