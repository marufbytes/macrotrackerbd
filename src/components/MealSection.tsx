import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Plus, Trash2 } from 'lucide-react';
import type { MealItem } from '../types';
import { gramsToServings, itemGrams, itemTotals, sumTotals } from '../utils/nutrition';

interface Props {
  label: string;
  icon: LucideIcon;
  items: MealItem[];
  onAdd: () => void;
  onSetServings: (logId: string, servings: number) => void;
  onRemove: (logId: string) => void;
  collapseTick: number;
}

const STEPS = [0.5, 1, 1.5, 2];

function ItemRow({
  item,
  onSetServings,
  onRemove,
}: {
  item: MealItem;
  onSetServings: (servings: number) => void;
  onRemove: () => void;
}) {
  const [gramsDraft, setGramsDraft] = useState<string | null>(null);
  const t = itemTotals(item);
  const grams = itemGrams(item);
  const unit = item.food.unit ?? (item.food.servingSize.toLowerCase().includes('ml') ? 'ml' : 'g');

  const commitGrams = () => {
    const g = Number(gramsDraft);
    if (gramsDraft !== null && g > 0) onSetServings(gramsToServings(item.food, g));
    setGramsDraft(null);
  };

  return (
    <li className="space-y-2 px-4 py-3 sm:px-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold leading-snug">{item.food.name}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-300">{Math.round(t.calories)} kcal</span>
            <span>Protein {Math.round(t.protein)}g</span>
            <span>Carbs {Math.round(t.carbs)}g</span>
            <span>Fat {Math.round(t.fat)}g</span>
          </div>
        </div>
        <button
          onClick={onRemove}
          aria-label={`Remove ${item.food.name}`}
          className="shrink-0 rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {STEPS.map((s) => (
          <button
            key={s}
            onClick={() => onSetServings(s)}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
              item.servings === s
                ? 'bg-indigo-500 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {s}x
          </button>
        ))}
        <div className="relative ml-auto">
          <input
            type="number"
            inputMode="decimal"
            min={1}
            value={gramsDraft ?? grams}
            onChange={(e) => setGramsDraft(e.target.value)}
            onBlur={commitGrams}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            aria-label={`Custom ${unit}`}
            className="w-24 rounded-lg border border-slate-300 bg-white py-1 pl-2 pr-7 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
          />
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">{unit}</span>
        </div>
      </div>
      <div className="text-[11px] text-slate-400">Serving: {item.food.servingSize}</div>
    </li>
  );
}

export default function MealSection({ label, icon: Icon, items, onAdd, onSetServings, onRemove, collapseTick }: Props) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [collapseTick]);
  const total = sumTotals(items);
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-2 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold">{label}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {Math.round(total.calories)} kcal · Protein {Math.round(total.protein)}g · Carbs {Math.round(total.carbs)}g · Fat {Math.round(total.fat)}g
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {items.length > 0 && (
            <button
              onClick={() => setOpen((o) => !o)}
              className={`rounded-lg border px-3 py-2 text-xs font-bold shadow-sm transition ${
                open
                  ? 'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-500'
                  : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20'
              }`}
            >
              {open ? 'Hide' : `View (${items.length})`}
            </button>
          )}
          <button
            onClick={onAdd}
            className="flex items-center gap-1 rounded-lg bg-indigo-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </div>
      {open && items.length > 0 && (
        <ul className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/50">
          {items.map((item) => (
            <ItemRow
              key={item.logId}
              item={item}
              onSetServings={(s) => onSetServings(item.logId, s)}
              onRemove={() => onRemove(item.logId)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

