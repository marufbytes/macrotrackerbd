import { useEffect, useRef, useState } from 'react';
import { Camera, Check, Loader2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { api } from '../services/api';
import type { AiParsedItem, MacroMealSuggestion } from '../services/api';

interface Props {
  loggedIn: boolean;
  date: string;
  onLoginClick: () => void;
  /** Called after items have been saved so the day can be reloaded. */
  onLogged: () => void;
  remaining: { calories: number; protein: number; carbs: number; fat: number };
  onLogSuggestion: (suggestion: MacroMealSuggestion) => void;
}

interface DraftItem extends AiParsedItem {
  key: number;
  baseAmount: number;
}

const MEAL_OPTIONS = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snacks', label: 'Snacks - Day' },
  { value: 'snacks_night', label: 'Snacks - Night' },
];

const MAX_WIDTH = 1024;

/** Downscale an image file to max 1024px wide JPEG and return raw Base64 (no data: prefix). */
async function compressImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image'));
      el.src = url;
    });
    const scale = Math.min(1, MAX_WIDTH / img.naturalWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not supported in this browser');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  } finally {
    URL.revokeObjectURL(url);
  }
}

const inputCls =
  'w-full rounded-lg border border-[#DCE7E2] bg-white px-2 py-1.5 text-sm text-[#0F1F1C] focus:border-[#059669] focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100 dark:focus:border-emerald-500';
const cleanFoodName = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, '').trim();

let keySeq = 0;

export default function AiQuickLog({ loggedIn, date, onLoginClick, onLogged, remaining, onLogSuggestion }: Props) {
  const [text, setText] = useState('');
  const [defaultMeal, setDefaultMeal] = useState('auto');
  const [image, setImage] = useState<string | null>(null);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState<MacroMealSuggestion[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestionError, setSuggestionError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSuggestions([]);
    setSuggestionError('');
  }, [date, remaining.calories, remaining.protein, remaining.carbs, remaining.fat]);

  const suggestMeals = async () => {
    if (!loggedIn) { onLoginClick(); return; }
    setSuggesting(true);
    setSuggestionError('');
    try {
      const result = await api.suggestMealByMacros({ mode: 'remaining-macros', date, remainingCalories: remaining.calories, remainingProtein: remaining.protein, remainingCarbs: remaining.carbs, remainingFat: remaining.fat });
      setSuggestions(result.meals);
      if (result.meals.length === 0) setSuggestionError('No ideas came back. Try again in a moment.');
    } catch (e) {
      setSuggestionError(e instanceof Error ? e.message : 'Could not suggest meals.');
    } finally { setSuggesting(false); }
  };

  if (!loggedIn) return <section className="rounded-2xl border border-[#BDE5D6] bg-gradient-to-br from-[#F0FDF9] to-[#F4F9F7] p-4 shadow-[0_2px_10px_rgba(15,31,28,0.05)] dark:border-[#1F3A34] dark:from-[#101F1D] dark:to-[#131C21]"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-bold"><Sparkles className="h-4 w-4 text-[#059669] dark:text-emerald-400" /> Quick Add with Gemini</h3><button onClick={suggestMeals} className="flex items-center gap-1.5 rounded-xl border border-[#059669]/40 bg-white px-3 py-2 text-xs font-bold text-[#059669] transition hover:bg-[#ECFDF5] dark:border-emerald-500/40 dark:bg-[#0E1519] dark:text-emerald-400 dark:hover:bg-emerald-500/10"><Sparkles className="h-4 w-4"/>Suggest Meal</button></div><p className="mt-1 text-sm text-[#4A5D57] dark:text-slate-400">Log in to use AI meal suggestions and quick logging.</p><button onClick={onLoginClick} className="mt-2 rounded-lg bg-[#059669] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#047857]">Log in</button></section>;

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    try {
      setImage(await compressImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not process image');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const analyze = async () => {
    if (!text.trim() && !image) return;
    setError('');
    setParsing(true);
    try {
      const { items: parsed } = await api.parseMeal({
        text: text.trim() || undefined,
        imageBase64: image ?? undefined,
        mimeType: image ? 'image/jpeg' : undefined,
      });
      if (parsed.length === 0) setError('No food items found. Try describing your meal differently.');
      setItems(parsed.map((p) => {
        const quantity = p.isLiquid ? 1 : p.quantity;
        const amount = p.isLiquid ? p.amount * p.quantity : p.amount;
        return {
          ...p,
          mealType: defaultMeal === 'auto' ? p.mealType : defaultMeal,
          foodName: cleanFoodName(p.foodName),
          calories: p.isLiquid ? p.calories * p.quantity : p.calories,
          protein: p.isLiquid ? p.protein * p.quantity : p.protein,
          carbs: p.isLiquid ? p.carbs * p.quantity : p.carbs,
          fat: p.isLiquid ? p.fat * p.quantity : p.fat,
          quantity,
          amount,
          key: ++keySeq,
          baseAmount: amount / (p.size === 'small' ? 0.75 : p.size === 'large' ? 1.35 : 1),
        };
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gemini request failed');
    } finally {
      setParsing(false);
    }
  };

  const patch = (key: number, p: Partial<AiParsedItem>) =>
    setItems((list) =>
      list.map((i) => {
        if (i.key !== key) return i;
        const next = { ...i, ...p };
        if (typeof p.foodName === 'string') next.foodName = cleanFoodName(p.foodName);
        if ('amount' in p || 'size' in p) {
          const amount = next.amount;
          const ratio = i.amount > 0 ? amount / i.amount : 1;
          next.calories = Math.round(i.calories * ratio);
          next.protein = Math.round(i.protein * ratio * 10) / 10;
          next.carbs = Math.round(i.carbs * ratio * 10) / 10;
          next.fat = Math.round(i.fat * ratio * 10) / 10;
        } else if ('protein' in p || 'carbs' in p || 'fat' in p) {
          next.calories = Math.round(next.protein * 4 + next.carbs * 4 + next.fat * 9);
        } else if ('calories' in p) {
          const oldCalories = i.protein * 4 + i.carbs * 4 + i.fat * 9;
          const ratio = oldCalories > 0 ? next.calories / oldCalories : 1;
          next.protein = Math.round(i.protein * ratio * 10) / 10;
          next.carbs = Math.round(i.carbs * ratio * 10) / 10;
          next.fat = Math.round(i.fat * ratio * 10) / 10;
          next.calories = Math.round(next.protein * 4 + next.carbs * 4 + next.fat * 9);
        }
        return next;
      }),
    );

  const numField = (value: string) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  const logAll = async () => {
    const valid = items.filter((i) => i.foodName.trim() && i.quantity > 0);
    if (valid.length === 0) {
      setError('Add a name and a quantity above 0 for each item.');
      return;
    }
    setSaving(true);
    setError('');
    const failed: DraftItem[] = [];
    for (const { key: _key, ...meal } of valid) {
      try {
        const unit = meal.isLiquid ? 'ml' : 'g';
        await api.addMeal(date, { ...meal, foodName: `${meal.foodName.trim()} [portion:${meal.amount}${unit}]` });
      } catch (e) {
        failed.push({ ...meal, key: ++keySeq });
        setError(e instanceof Error ? e.message : 'Failed to save');
      }
    }
    setSaving(false);
    onLogged();
    if (failed.length === 0) {
      setItems([]);
      setText('');
      setImage(null);
    } else {
      setItems(failed);
    }
  };

  const total = items.reduce((s, i) => s + Math.round(i.calories) * i.quantity, 0);

  return (
    <section className="rounded-2xl border border-[#BDE5D6] bg-gradient-to-br from-[#F0FDF9] to-[#F4F9F7] p-4 shadow-[0_2px_10px_rgba(15,31,28,0.05)] dark:border-[#1F3A34] dark:from-[#101F1D] dark:to-[#131C21]">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-bold"><Sparkles className="h-4 w-4 text-[#059669] dark:text-emerald-400" /> Quick Add with Gemini</h3><button onClick={suggestMeals} disabled={suggesting} className="flex items-center gap-1.5 rounded-xl border border-[#059669]/40 bg-white px-3 py-2 text-xs font-bold text-[#059669] transition hover:bg-[#ECFDF5] disabled:opacity-50 dark:border-emerald-500/40 dark:bg-[#0E1519] dark:text-emerald-400 dark:hover:bg-emerald-500/10">{suggesting ? <Loader2 className="h-4 w-4 animate-spin"/> : <Sparkles className="h-4 w-4"/>} Suggest Meal</button></div>
      <p className="mt-1 text-xs text-[#4A5D57] dark:text-slate-400">
        e.g. &quot;2 cup bhaat, 1 piece rui mach, r dal&quot;, or upload a photo of your plate.
      </p>

      <div className="mt-3 flex flex-col gap-2 md:flex-row">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !parsing && analyze()}
          maxLength={1000}
          placeholder="Aj lunch e ki khaiso?"
          className="w-full min-w-0 rounded-xl border border-[#DCE7E2] bg-white px-3 py-2 text-sm text-[#0F1F1C] placeholder:text-[#647871] focus:border-[#059669] focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 md:flex-1"
        />
        <div className="flex w-full items-center gap-2 md:w-auto">
          <select
            aria-label="Default meal"
            value={defaultMeal}
            onChange={(e) => setDefaultMeal(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-[#DCE7E2] bg-white px-2 py-2 text-sm text-[#0F1F1C] focus:border-[#059669] focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100 dark:focus:border-emerald-500 md:max-w-40 md:flex-none"
          >
            <option value="auto">Auto (by Gemini)</option>
            {MEAL_OPTIONS.map((meal) => <option key={meal.value} value={meal.value}>{meal.label}</option>)}
          </select>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <button
            onClick={() => fileRef.current?.click()}
            title="Upload or take a photo"
            aria-label="Upload or take a photo"
            className="flex shrink-0 items-center justify-center self-stretch rounded-xl border border-[#DCE7E2] bg-white px-3 text-[#4A5D57] transition hover:bg-[#E2EBE7] hover:text-[#0F1F1C] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]"
          >
            <Camera className="h-5 w-5" />
          </button>
          <button
            onClick={analyze}
            disabled={parsing || (!text.trim() && !image)}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0D625B] disabled:opacity-50 dark:bg-[#059669] dark:hover:bg-[#047857]"
          >
            {parsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Analyze
          </button>
        </div>
      </div>

      {suggestionError && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">{suggestionError}</p>}
      {suggestions.length > 0 && <div className="mt-4 grid gap-2 md:grid-cols-3">{suggestions.map((suggestion, index) => <article key={`${suggestion.name}-${index}`} className="rounded-xl border border-[#A7F3D0] bg-white p-3 dark:border-emerald-500/20 dark:bg-[#0E1519]"><div className="flex items-start justify-between gap-2"><h4 className="text-sm font-bold">{suggestion.name}</h4><span className="shrink-0 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold capitalize text-[#065F46] dark:bg-emerald-500/15 dark:text-emerald-300">{MEAL_OPTIONS.find((meal) => meal.value === suggestion.mealType)?.label ?? 'Snacks'}</span></div><p className="mt-1 text-xs text-[#4A5D57] dark:text-slate-400">{suggestion.portion}</p><p className="mt-2 text-xs font-semibold text-[#0F1F1C] dark:text-slate-300">{suggestion.calories} kcal · P {suggestion.protein}g · C {suggestion.carbs}g · F {suggestion.fat}g</p><button onClick={() => onLogSuggestion(suggestion)} className="mt-3 flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#047857]"><Plus className="h-3.5 w-3.5"/>Log Meal</button></article>)}</div>}

      {image && (
        <div className="mt-3 flex items-center gap-3">
          <img src={`data:image/jpeg;base64,${image}`} alt="Plate preview" className="h-16 w-16 rounded-lg object-cover" />
          <button
            onClick={() => setImage(null)}
            className="flex items-center gap-1 text-xs font-semibold text-[#4A5D57] hover:text-rose-500 dark:text-slate-400"
          >
            <X className="h-3.5 w-3.5" /> Remove photo
          </button>
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
          {error}
        </p>
      )}

      {items.length > 0 && (
        <div className="mt-4 space-y-3">
          <ul className="space-y-3">
            {items.map((i) => (
              <li
                key={i.key}
                className="space-y-2 rounded-xl border border-[#DCE7E2] bg-white p-3 dark:border-[#1F2D35] dark:bg-[#0E1519]"
              >
                <div className="flex gap-2">
                  <input
                    value={i.foodName}
                    onChange={(e) => patch(i.key, { foodName: e.target.value })}
                    className={`${inputCls} flex-1 font-semibold`}
                    aria-label="Food name"
                  />
                  <button
                    onClick={() => setItems((l) => l.filter((x) => x.key !== i.key))}
                    className="rounded-lg p-2 text-[#647871] transition hover:bg-rose-50 hover:text-rose-500 dark:text-slate-400 dark:hover:bg-rose-500/10"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  <label className="col-span-3 text-xs text-[#4A5D57] dark:text-slate-400 sm:col-span-2">
                    Meal
                    <select
                      value={i.mealType}
                      onChange={(e) => patch(i.key, { mealType: e.target.value })}
                      className={inputCls}
                    >
                      {MEAL_OPTIONS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  {(
                    [
                      ['calories', 'kcal'],
                      ['protein', 'Protein (g)'],
                      ['carbs', 'Carbs (g)'],
                      ['fat', 'Fat (g)'],
                    ] as const
                  ).map(([field, label]) => (
                    <label key={field} className="text-xs text-[#4A5D57] dark:text-slate-400">
                      {label}
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={i[field]}
                        onChange={(e) => patch(i.key, { [field]: numField(e.target.value) })}
                        className={inputCls}
                      />
                    </label>
                  ))}
                  {!i.isLiquid && <label className="text-xs text-[#4A5D57] dark:text-slate-400">Qty
                    <input type="number" min={0.1} step={0.5} value={i.quantity} onChange={(e) => patch(i.key, { quantity: numField(e.target.value) })} className={inputCls} />
                  </label>}
                  <label className="text-xs text-[#4A5D57] dark:text-slate-400">{i.isLiquid ? 'Amount (ml)' : 'Weight (g)'}
                    <input type="number" min={1} step={5} value={i.amount} onChange={(e) => patch(i.key, { amount: numField(e.target.value) })} className={inputCls} />
                  </label>
                  {!i.isLiquid && <label className="text-xs text-[#4A5D57] dark:text-slate-400">Size
                    <select value={i.size} onChange={(e) => { const size = e.target.value as DraftItem['size']; const factor = size === 'small' ? 0.75 : size === 'large' ? 1.35 : 1; patch(i.key, { size, amount: Math.round((i.baseAmount * factor) / 5) * 5 }); }} className={inputCls}>
                      {(['small', 'medium', 'large'] as const).map((size) => { const factor = size === 'small' ? 0.75 : size === 'large' ? 1.35 : 1; const grams = Math.round((i.baseAmount * factor) / 5) * 5; return <option key={size} value={size}>{size[0].toUpperCase() + size.slice(1)} ({grams}g)</option>; })}
                    </select>
                  </label>}
                </div>
                <p className="text-xs text-[#647871] dark:text-slate-400">
                  Nutrition values are per unit; total {Math.round(i.calories) * i.quantity} kcal.
                </p>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-[#4A5D57] dark:text-slate-400">
              Total: {Math.round(total)} kcal
            </span>
            <button
              onClick={logAll}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#047857] disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Log All
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
