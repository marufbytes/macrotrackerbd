import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Plus, Trash2 } from 'lucide-react';
import type { MealItem } from '../types';
import { gramsToServings, itemGrams, itemTotals, sumTotals } from '../utils/nutrition';

interface Props {
  label: string;
  icon: LucideIcon;
  badgeClass: string;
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
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#4A5D57] dark:text-slate-400">
            <span className="font-semibold text-[#0F1F1C] dark:text-slate-200">{Math.round(t.calories)} kcal</span>
            <span>Protein {Math.round(t.protein)}g</span>
            <span>Carbs {Math.round(t.carbs)}g</span>
            <span>Fat {Math.round(t.fat)}g</span>
          </div>
        </div>
        <button
          onClick={onRemove}
          aria-label={`Remove ${item.food.name}`}
          className="shrink-0 rounded-md p-1.5 text-[#647871] transition hover:bg-rose-50 hover:text-rose-500 dark:text-slate-400 dark:hover:bg-rose-500/10"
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
                ? 'bg-[#059669] text-white'
                : 'bg-[#E2EBE7] text-[#4A5D57] hover:bg-[#D5E0DB] dark:bg-[#1F2D35] dark:text-slate-300 dark:hover:bg-[#2A3B45]'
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
            className="w-24 rounded-lg border border-[#DCE7E2] bg-white py-1 pl-2 pr-7 text-sm text-[#0F1F1C] focus:border-[#059669] focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100 dark:focus:border-emerald-500"
          />
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[#647871] dark:text-slate-400">{unit}</span>
        </div>
      </div>
      <div className="text-[11px] text-[#647871] dark:text-slate-500">Serving: {item.food.servingSize}</div>
    </li>
  );
}

export default function MealSection({ label, icon: Icon, badgeClass, items, onAdd, onSetServings, onRemove, collapseTick }: Props) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [collapseTick]);
  const total = sumTotals(items);
  return (
    <div className="overflow-hidden rounded-2xl border border-[#D5E0DB] bg-white shadow-[0_2px_10px_rgba(15,31,28,0.05)] transition-colors dark:border-[#223139] dark:bg-[#131C21]">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-4">
        <div className="flex items-center gap-3">
          <div className={`rounded-xl p-2 ${badgeClass}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold">{label}</h3>
            <p className="text-xs text-[#4A5D57] dark:text-slate-400">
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
                  ? 'border-[#059669] bg-[#059669] text-white hover:bg-[#047857]'
                  : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] hover:bg-[#D1FAE5] dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20'
              }`}
            >
              {open ? 'Hide' : `View (${items.length})`}
            </button>
          )}
          <button
            onClick={onAdd}
            className="flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#047857]"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </div>
      {open && items.length > 0 && (
        <ul className="divide-y divide-[#DCE7E2] border-t border-[#DCE7E2] bg-[#F4F8F6]/70 dark:divide-[#1F2D35] dark:border-[#223139] dark:bg-[#0E1519]/60">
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

