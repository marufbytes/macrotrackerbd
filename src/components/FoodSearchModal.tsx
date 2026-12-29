import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Check, Database, Minus, Plus, Search, Trash2, Utensils, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Food, MealKey } from '../types';
import { allFoods, foodCategories } from '../data/foods';

interface Props {
  open: boolean;
  mealType: MealKey | null;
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

type Tab = 'local' | 'custom';
const customInputCls =
  'w-full rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] px-3 py-2 text-sm text-[#0F1F1C] focus:border-[#059669] focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100 dark:focus:border-emerald-500';

function FoodRow({ food, quantity, onSelect }: { food: Food; quantity: number; onSelect: (f: Food) => void }) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <div className="text-sm font-semibold leading-snug">{food.name}</div>
        <div className="text-xs text-[#4A5D57] dark:text-slate-400">
          {food.servingSize} · {food.calories} kcal
        </div>
        <div className="text-[11px] text-[#647871] dark:text-slate-500">
          Protein {food.protein}g · Carbs {food.carbs}g · Fat {food.fat}g
        </div>
      </div>
      <button
        onClick={() => onSelect(food)}
        aria-label={`Add ${food.name}`}
        className={`shrink-0 rounded-lg p-2 transition ${
          quantity
            ? 'bg-[#059669] text-white hover:bg-[#047857]'
            : 'bg-[#E2EBE7] text-[#0F1F1C] hover:bg-[#059669] hover:text-white dark:bg-[#1F2D35] dark:text-slate-300 dark:hover:bg-[#059669] dark:hover:text-white'
        }`}
      >
        {quantity ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      </button>
    </li>
  );
}

export default function FoodSearchModal({ open, mealType, mealLabel, onClose, onSelect, staged, onStage, onSetQuantity, onCommit, totalCalories, customFoods, onCreateCustomFood, onDeleteCustomFood }: Props) {
  const [tab, setTab] = useState<Tab>('local');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [customName, setCustomName] = useState('');
  const [servingLabel, setServingLabel] = useState('1 serving');
  const [servingGrams, setServingGrams] = useState('100');
  const [customNutrition, setCustomNutrition] = useState({ calories: '', protein: '', carbs: '', fat: '' });
  const [savingCustom, setSavingCustom] = useState(false);
  const [customError, setCustomError] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const resetState = useCallback(() => {
    setQuery('');
    setCategory('All');
    setTab('local');
    if (listRef.current) listRef.current.scrollTop = 0;
  }, []);

  useEffect(() => {
    resetState();
  }, [open, mealType, resetState]);

  const handleClose = useCallback(() => {
    resetState();
    onClose();
  }, [resetState, onClose]);

  const handleCommit = useCallback(() => {
    resetState();
    onCommit();
  }, [resetState, onCommit]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && handleClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, handleClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allFoods.filter(
      (f) => (category === 'All' || f.category === category) && (!q || `${f.name} ${(f.aliases ?? []).join(' ')}`.toLowerCase().includes(q)),
    );
  }, [query, category]);

  if (!open) return null;

  const tabBtn = (t: Tab, label: string, Icon: LucideIcon) => (
    <button
      onClick={() => setTab(t)}
      className={`flex flex-1 items-center justify-center gap-2 border-b-2 py-3 text-sm font-semibold transition ${
        tab === t
          ? 'border-[#059669] text-[#059669] dark:border-emerald-400 dark:text-emerald-400'
          : 'border-transparent text-[#4A5D57] hover:text-[#0F1F1C] dark:text-slate-400 dark:hover:text-slate-200'
      }`}
    >
      <Icon className="h-4 w-4" /> {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1114]/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={handleClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#D5E0DB] bg-white text-[#0F1F1C] shadow-2xl dark:border-[#223139] dark:bg-[#131C21] dark:text-slate-100 sm:h-[80vh] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between px-5 pt-4">
          <div>
            <h2 className="text-lg font-bold">Add Food</h2>
            <p className="text-xs text-[#4A5D57] dark:text-slate-400">
              Adding to <strong className="text-[#059669] dark:text-emerald-400">{mealLabel}</strong>
            </p>
          </div>
          <button onClick={handleClose} aria-label="Close" className="rounded-lg p-2 text-[#4A5D57] hover:bg-[#F4F8F6] dark:text-slate-400 dark:hover:bg-[#1A262D]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2 flex border-b border-[#D5E0DB] dark:border-[#223139]">
          {tabBtn('local', 'Local Database', Database)}
          {tabBtn('custom', '+ Custom Food', Utensils)}
        </div>

        {staged.length > 0 && <div className="mx-5 mt-3 max-h-28 shrink-0 space-y-1 overflow-y-auto rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] p-2 dark:border-[#1F2D35] dark:bg-[#0E1519] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {staged.map(({ food, quantity }) => <div key={food.id} className="flex items-center justify-between gap-2 text-xs"><span className="truncate font-medium">{food.name}</span><div className="flex items-center gap-2"><button aria-label={`Decrease ${food.name}`} onClick={() => onSetQuantity(food.id, quantity - 1)} className="rounded p-1 hover:bg-[#E2EBE7] dark:hover:bg-[#1F2D35]"><Minus className="h-3 w-3" /></button><span>{quantity}</span><button aria-label={`Increase ${food.name}`} onClick={() => onStage(food)} className="rounded p-1 hover:bg-[#E2EBE7] dark:hover:bg-[#1F2D35]"><Plus className="h-3 w-3" /></button></div></div>)}
        </div>}
        {tab === 'local' ? (
          <div className="flex min-h-0 flex-1 flex-col px-5 pt-4">
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647871] dark:text-slate-400" />
              <input
                ref={searchInputRef}
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search e.g. ilish, biryani, ruti..."
                className="w-full rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] py-2.5 pl-9 pr-9 text-sm text-[#0F1F1C] placeholder:text-[#647871] focus:border-[#059669] focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    if (listRef.current) listRef.current.scrollTop = 0;
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#647871] transition hover:bg-[#E2EBE7] hover:text-[#0F1F1C] dark:text-slate-400 dark:hover:bg-[#1F2D35] dark:hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="mb-2 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
              {['All', ...foodCategories].map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    category === c
                      ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'border-[#DCE7E2] bg-[#F4F8F6] text-[#4A5D57] hover:bg-[#E2EBE7] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-400 dark:hover:bg-[#1A262D]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <ul ref={listRef} className="min-h-0 flex-1 divide-y divide-[#DCE7E2] overflow-y-auto pb-4 dark:divide-[#1F2D35] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {filtered.map((f) => (
                <FoodRow key={f.id} food={f} quantity={staged.find((s) => s.food.id === f.id)?.quantity ?? 0} onSelect={onSelect} />
              ))}
              {filtered.length === 0 && (
                <li className="py-10 text-center text-sm text-[#4A5D57] dark:text-slate-400">
                  No matching foods. Try adding it under the + Custom Food tab.
                </li>
              )}
            </ul>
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
            }} className="shrink-0 space-y-2.5 rounded-2xl border border-[#DCE7E2] bg-[#F4F8F6] p-3 dark:border-[#1F2D35] dark:bg-[#0E1519]">
              <div className="grid grid-cols-2 gap-2"><input required maxLength={100} value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Food name" className={customInputCls}/><input required maxLength={60} value={servingLabel} onChange={(e) => setServingLabel(e.target.value)} placeholder="Serving label (e.g. 1 bowl)" className={customInputCls}/></div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5"><input required type="number" min="0.1" step="any" value={servingGrams} onChange={(e) => setServingGrams(e.target.value)} placeholder="Weight g/ml" aria-label="Serving weight or volume in grams or milliliters" className={customInputCls}/>{(['calories', 'protein', 'carbs', 'fat'] as const).map((key) => <input key={key} required type="number" min="0" step="any" value={customNutrition[key]} onChange={(e) => setCustomNutrition((n) => ({ ...n, [key]: e.target.value }))} placeholder={key === 'calories' ? 'kcal' : `${key} g`} aria-label={key} className={customInputCls}/>)}</div>
              {customError && <p role="alert" className="text-xs font-semibold text-rose-500">{customError}</p>}
              <button disabled={savingCustom} className="w-full rounded-xl bg-[#059669] py-2 text-sm font-bold text-white transition hover:bg-[#047857] disabled:opacity-60">{savingCustom ? 'Saving…' : 'Save Custom Food'}</button>
            </form>
            <div className="min-h-0 flex-1 overflow-y-auto py-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"><h3 className="py-2 text-xs font-bold uppercase tracking-wide text-[#4A5D57] dark:text-slate-400">Saved custom foods</h3><ul className="divide-y divide-[#DCE7E2] dark:divide-[#1F2D35]">{customFoods.map((food) => <li key={food.id} className="flex items-center justify-between gap-2 py-2"><div className="min-w-0"><p className="truncate text-sm font-semibold">{food.name}</p><p className="text-xs text-[#4A5D57] dark:text-slate-400">{food.servingSize} · {food.calories} kcal</p></div><div className="flex shrink-0 items-center gap-1"><button onClick={() => onSelect(food)} aria-label={`Stage ${food.name}`} className="rounded-lg bg-[#059669] p-2 text-white transition hover:bg-[#047857]"><Plus className="h-4 w-4"/></button><button onClick={() => { void onDeleteCustomFood(food.id).catch((error) => setCustomError(error instanceof Error ? error.message : 'Could not delete this food.')); }} aria-label={`Delete ${food.name}`} className="rounded-lg p-2 text-[#647871] hover:bg-rose-50 hover:text-rose-500 dark:text-slate-400 dark:hover:bg-rose-500/10"><Trash2 className="h-4 w-4"/></button></div></li>)}</ul>{customFoods.length === 0 && <p className="py-5 text-center text-xs text-[#4A5D57] dark:text-slate-400">Your saved foods will appear here.</p>}</div>
          </div>
        )}
        {staged.length > 0 && <div className="sticky bottom-0 flex shrink-0 items-center justify-between gap-3 border-t border-[#D5E0DB] bg-white px-5 py-3 shadow-[0_-8px_20px_rgba(15,31,28,0.06)] dark:border-[#223139] dark:bg-[#131C21]"><div className="text-xs text-[#4A5D57] dark:text-slate-400">{staged.reduce((n, s) => n + s.quantity, 0)} items <span className="font-bold text-[#0F1F1C] dark:text-slate-100">· {Math.round(totalCalories)} kcal</span></div><button onClick={handleCommit} className="rounded-xl bg-[#059669] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#047857]">Add to {mealLabel} ({staged.reduce((n, s) => n + s.quantity, 0)})</button></div>}
      </div>
    </div>
  );
}

