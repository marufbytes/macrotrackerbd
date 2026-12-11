import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Check, Database, Globe, Loader2, Minus, Plus, ScanBarcode, Search, Trash2, Utensils, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Food } from '../types';
import { allFoods, foodCategories } from '../data/foods';
import { lookupBarcode, searchOpenFoodFacts } from '../services/openFoodFacts';

interface Props {
  open: boolean;
  mealLabel: string;
  onClose: () => void;
  onSelect: (food: Food) => void;
  staged: { food: Food; quantity: number }[];
  onStage: (food: Food) => void;
  onSetQuantity: (foodId: string, quantity: number) => void;
  onCommit: () => void;
  totalCalories: number;
  customFoods: Food[];
  onCreateCustomFood: (food: Omit<Food, 'id' | 'category' | 'source'>) => Promise<void>;
  onDeleteCustomFood: (id: string) => Promise<void>;
}

type Tab = 'local' | 'live' | 'custom';
const customInputCls = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950';

function FoodRow({ food, quantity, onSelect }: { food: Food; quantity: number; onSelect: (f: Food) => void }) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <div className="text-sm font-semibold leading-snug">{food.name}</div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {food.servingSize} · {food.calories} kcal
        </div>
        <div className="text-[11px] text-slate-400">
          Protein {food.protein}g · Carbs {food.carbs}g · Fat {food.fat}g
        </div>
      </div>
      <button
        onClick={() => onSelect(food)}
        aria-label={`Add ${food.name}`}
        className="shrink-0 rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-indigo-500 hover:text-white dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-500"
      >
        {quantity ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      </button>
    </li>
  );
}

export default function FoodSearchModal({ open, mealLabel, onClose, onSelect, staged, onStage, onSetQuantity, onCommit, totalCalories, customFoods, onCreateCustomFood, onDeleteCustomFood }: Props) {
  const [tab, setTab] = useState<Tab>('local');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [liveQuery, setLiveQuery] = useState('');
  const [liveResults, setLiveResults] = useState<Food[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [customName, setCustomName] = useState('');
  const [servingLabel, setServingLabel] = useState('1 serving');
  const [servingGrams, setServingGrams] = useState('100');
  const [customNutrition, setCustomNutrition] = useState({ calories: '', protein: '', carbs: '', fat: '' });
  const [savingCustom, setSavingCustom] = useState(false);
  const [customError, setCustomError] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allFoods.filter(
      (f) => (category === 'All' || f.category === category) && (!q || `${f.name} ${(f.aliases ?? []).join(' ')}`.toLowerCase().includes(q)),
    );
  }, [query, category]);

  const runLive = async () => {
    const q = liveQuery.trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      if (/^\d{8,14}$/.test(q)) {
        const product = await lookupBarcode(q);
        setLiveResults(product ? [product] : []);
      } else {
        setLiveResults(await searchOpenFoodFacts(q));
      }
    } catch (e) {
      setLiveResults([]);
      setError(e instanceof Error ? e.message : 'Search failed. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  const tabBtn = (t: Tab, label: string, Icon: LucideIcon) => (
    <button
      onClick={() => setTab(t)}
      className={`flex flex-1 items-center justify-center gap-2 border-b-2 py-3 text-sm font-semibold transition ${
        tab === t
          ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
          : 'border-transparent text-slate-500 dark:text-slate-400'
      }`}
    >
      <Icon className="h-4 w-4" /> {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 sm:h-[80vh] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between px-5 pt-4">
          <div>
            <h2 className="text-lg font-bold">Add Food</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adding to <strong className="text-indigo-600 dark:text-indigo-400">{mealLabel}</strong>
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2 flex border-b border-slate-200 dark:border-slate-800">
          {tabBtn('local', 'Local Database', Database)}
          {tabBtn('live', 'Live Search', Globe)}
          {tabBtn('custom', '+ Custom Food', Utensils)}
        </div>

        {staged.length > 0 && <div className="mx-5 mt-3 max-h-28 shrink-0 space-y-1 overflow-y-auto rounded-xl bg-slate-50 p-2 dark:bg-slate-950 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {staged.map(({ food, quantity }) => <div key={food.id} className="flex items-center justify-between gap-2 text-xs"><span className="truncate font-medium">{food.name}</span><div className="flex items-center gap-2"><button aria-label={`Decrease ${food.name}`} onClick={() => onSetQuantity(food.id, quantity - 1)} className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"><Minus className="h-3 w-3" /></button><span>{quantity}</span><button aria-label={`Increase ${food.name}`} onClick={() => onStage(food)} className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"><Plus className="h-3 w-3" /></button></div></div>)}
        </div>}
        {tab === 'local' ? (
          <div className="flex min-h-0 flex-1 flex-col px-5 pt-4">
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search e.g. ilish, biryani, ruti..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-4 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950"
              />
            </div>
            <div className="mb-2 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
              {['All', ...foodCategories].map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    category === c
                      ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/20 dark:text-indigo-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto pb-4 dark:divide-slate-800 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {filtered.map((f) => (
                <FoodRow key={f.id} food={f} quantity={staged.find((s) => s.food.id === f.id)?.quantity ?? 0} onSelect={onSelect} />
              ))}
              {filtered.length === 0 && (
                <li className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No matching foods. Try the Live Search tab for packaged foods.
                </li>
              )}
            </ul>
          </div>
        ) : tab === 'live' ? (
          <div className="flex min-h-0 flex-1 flex-col px-5 pt-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runLive();
              }}
              className="mb-2 flex gap-2"
            >
              <div className="relative flex-1">
                <ScanBarcode className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={liveQuery}
                  onChange={(e) => setLiveQuery(e.target.value)}
                  placeholder="Product name or barcode number"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-4 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-60"
              >
                Search
              </button>
            </form>
            <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
              Powered by Open Food Facts. Nutrition is converted to one serving (or 100g if no serving is listed).
            </p>
            <div className="min-h-0 flex-1 overflow-y-auto pb-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {loading && (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Searching...
                </div>
              )}
              {error && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">{error}</div>}
              {!loading && !error && searched && liveResults.length === 0 && (
                <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">No products with nutrition data found.</div>
              )}
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {liveResults.map((f) => (
                  <FoodRow key={f.id} food={f} quantity={staged.find((s) => s.food.id === f.id)?.quantity ?? 0} onSelect={onSelect} />
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col px-5 pt-4">
            <form onSubmit={async (event: FormEvent) => {
              event.preventDefault();
              setCustomError(''); setSavingCustom(true);
              try {
                await onCreateCustomFood({
                  name: customName.trim(), servingSize: servingLabel.trim(), servingWeightGrams: Number(servingGrams),
                  unit: /ml/i.test(servingLabel) ? 'ml' : 'g', calories: Number(customNutrition.calories),
                  protein: Number(customNutrition.protein), carbs: Number(customNutrition.carbs), fat: Number(customNutrition.fat),
                });
                setCustomName(''); setCustomNutrition({ calories: '', protein: '', carbs: '', fat: '' });
              } catch (error) { setCustomError(error instanceof Error ? error.message : 'Could not save this food.'); }
              finally { setSavingCustom(false); }
            }} className="shrink-0 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="grid grid-cols-2 gap-2"><input required maxLength={100} value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Food name" className={customInputCls}/><input required maxLength={60} value={servingLabel} onChange={(e) => setServingLabel(e.target.value)} placeholder="Serving label (e.g. 1 bowl)" className={customInputCls}/></div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5"><input required type="number" min="0.1" step="any" value={servingGrams} onChange={(e) => setServingGrams(e.target.value)} placeholder="Weight g/ml" aria-label="Serving weight or volume in grams or milliliters" className={customInputCls}/>{(['calories', 'protein', 'carbs', 'fat'] as const).map((key) => <input key={key} required type="number" min="0" step="any" value={customNutrition[key]} onChange={(e) => setCustomNutrition((n) => ({ ...n, [key]: e.target.value }))} placeholder={key === 'calories' ? 'kcal' : `${key} g`} aria-label={key} className={customInputCls}/>)}</div>
              {customError && <p role="alert" className="text-xs font-semibold text-rose-500">{customError}</p>}
              <button disabled={savingCustom} className="w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-60">{savingCustom ? 'Saving…' : 'Save Custom Food'}</button>
            </form>
            <div className="min-h-0 flex-1 overflow-y-auto py-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"><h3 className="py-2 text-xs font-bold uppercase tracking-wide text-slate-500">Saved custom foods</h3><ul className="divide-y divide-slate-100 dark:divide-slate-800">{customFoods.map((food) => <li key={food.id} className="flex items-center justify-between gap-2 py-2"><div className="min-w-0"><p className="truncate text-sm font-semibold">{food.name}</p><p className="text-xs text-slate-500">{food.servingSize} · {food.calories} kcal</p></div><div className="flex shrink-0 items-center gap-1"><button onClick={() => onSelect(food)} aria-label={`Stage ${food.name}`} className="rounded-lg bg-emerald-600 p-2 text-white hover:bg-emerald-500"><Plus className="h-4 w-4"/></button><button onClick={() => { void onDeleteCustomFood(food.id).catch((error) => setCustomError(error instanceof Error ? error.message : 'Could not delete this food.')); }} aria-label={`Delete ${food.name}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"><Trash2 className="h-4 w-4"/></button></div></li>)}</ul>{customFoods.length === 0 && <p className="py-5 text-center text-xs text-slate-500">Your saved foods will appear here.</p>}</div>
          </div>
        )}
        {staged.length > 0 && <div className="sticky bottom-0 flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3 shadow-[0_-8px_20px_rgba(15,23,42,0.08)] dark:border-slate-800 dark:bg-slate-900"><div className="text-xs text-slate-500 dark:text-slate-400">{staged.reduce((n, s) => n + s.quantity, 0)} items <span className="font-bold text-slate-800 dark:text-slate-100">· {Math.round(totalCalories)} kcal</span></div><button onClick={onCommit} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500">Add to {mealLabel} ({staged.reduce((n, s) => n + s.quantity, 0)})</button></div>}
      </div>
    </div>
  );
}

