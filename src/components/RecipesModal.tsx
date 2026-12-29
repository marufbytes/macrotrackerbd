import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Loader2, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { api } from '../services/api';
import type { Recipe, RecipeIngredient } from '../services/api';
import { allFoods } from '../data/foods';
import type { Food } from '../types';

interface Props {
  open: boolean;
  /** Date (YYYY-MM-DD) that "log 1 serving" saves to */
  date: string;
  onClose: () => void;
  onLogged: () => void;
}

const MEALS = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snacks', label: 'Snacks' },
  { value: 'snacks_night', label: 'Snacks - Night' },
];

const field =
  'rounded-lg border border-[#DCE7E2] bg-white px-2 py-1.5 text-sm text-[#0F1F1C] focus:border-[#059669] focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100 dark:focus:border-emerald-500';
const r1 = (n: number) => Math.round(n * 10) / 10;
const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

export default function RecipesModal({ open, date, onClose, onLogged }: Props) {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mealFor, setMealFor] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const [building, setBuilding] = useState(false);
  const [name, setName] = useState('');
  const [servings, setServings] = useState('1');
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiDescription, setAiDescription] = useState('');
  const [calculating, setCalculating] = useState(false);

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

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setNotice('');
    api
      .getRecipes()
      .then(({ recipes: r }) => !cancelled && setRecipes(r))
      .catch((e) => !cancelled && setError(errMsg(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [open]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allFoods.filter((f) => f.name.toLowerCase().includes(q)).slice(0, 8);
  }, [query]);

  const totals = useMemo(() => {
    const sum = (k: 'calories' | 'protein' | 'carbs' | 'fat') =>
      ingredients.reduce((s, i) => s + i[k] * i.quantity, 0);
    const n = Math.max(0.1, Number(servings) || 1);
    return { calories: sum('calories') / n, protein: sum('protein') / n, carbs: sum('carbs') / n, fat: sum('fat') / n };
  }, [ingredients, servings]);

  const batchTotals = useMemo(() => {
    const sum = (k: 'calories' | 'protein' | 'carbs' | 'fat') => ingredients.reduce((s, i) => s + i[k] * i.quantity, 0);
    return { calories: sum('calories'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat') };
  }, [ingredients]);

  if (!open) return null;

  const addIngredient = (f: Food) => {
    setIngredients((l) => [
      ...l,
      {
        name: f.name,
        servingSize: f.servingSize,
        quantity: 1,
        calories: f.calories,
        protein: f.protein,
        carbs: f.carbs,
        fat: f.fat,
      },
    ]);
    setQuery('');
  };

  const calculateWithAi = async () => {
    if (!aiDescription.trim()) return;
    setCalculating(true);
    setError('');
    try {
      const { items } = await api.parseMeal({ text: aiDescription.trim() });
      if (items.length === 0) {
        setError('No ingredients found. Try listing the ingredients and amounts more clearly.');
        return;
      }
      setIngredients(items.map((item) => ({
        name: item.foodName.replace(/\s*\([^)]*\)\s*$/, '').trim(),
        servingSize: item.foodName.match(/\(([^)]+)\)/)?.[1] ?? '1 serving',
        quantity: item.quantity,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
      })));
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setCalculating(false);
    }
  };

  const resetBuilder = () => {
    setBuilding(false);
    setName('');
    setServings('1');
    setIngredients([]);
    setQuery('');
    setAiDescription('');
  };

  const save = async () => {
    const n = Number(servings);
    if (!name.trim()) return setError('Give your recipe a name.');
    if (!(n > 0)) return setError('Servings must be above 0.');
    if (ingredients.length === 0) return setError('Add at least one ingredient.');
    setSaving(true);
    setError('');
    try {
      const { recipe } = await api.saveRecipe({ name: name.trim(), servings: n, ingredients });
      setRecipes((r) => [recipe, ...r]);
      resetBuilder();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const logOne = async (r: Recipe) => {
    const mealType = mealFor[r.id] ?? 'lunch';
    setBusyId(r.id);
    setError('');
    setNotice('');
    try {
      await api.addMeal(date, {
        mealType,
        foodName: r.name,
        calories: r.caloriesPerServing,
        protein: r.proteinPerServing,
        carbs: r.carbsPerServing,
        fat: r.fatPerServing,
        quantity: 1,
      });
      setNotice(`Logged 1 serving of ${r.name} to ${mealType} (${date}).`);
      onLogged();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (r: Recipe) => {
    if (!window.confirm(`Delete recipe "${r.name}"?`)) return;
    setBusyId(r.id);
    try {
      await api.deleteRecipe(r.id);
      setRecipes((l) => l.filter((x) => x.id !== r.id));
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1114]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label="My Recipes"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#D5E0DB] bg-white text-[#0F1F1C] shadow-xl dark:border-[#223139] dark:bg-[#131C21] dark:text-slate-100 sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#D5E0DB] px-5 py-4 dark:border-[#223139]">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <BookOpen className="h-5 w-5 text-[#059669] dark:text-emerald-400" /> My Recipes
          </h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-[#4A5D57] hover:bg-[#F4F8F6] dark:text-slate-400 dark:hover:bg-[#1A262D]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">{error}</p>
          )}
          {notice && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
              {notice}
            </p>
          )}

          {!building ? (
            <button
              onClick={() => setBuilding(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#047857]"
            >
              <Plus className="h-4 w-4" /> New recipe
            </button>
          ) : (
            <div className="space-y-3 rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] p-4 dark:border-[#1F2D35] dark:bg-[#0E1519]">
              <div className="flex gap-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  placeholder="Recipe name (e.g. Amar Khichuri)"
                  className={`${field} flex-1`}
                />
                <label className="flex items-center gap-1.5 text-xs text-[#4A5D57] dark:text-slate-400">
                  Servings
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={servings}
                    onChange={(e) => setServings(e.target.value)}
                    className={`${field} w-20`}
                  />
                </label>
              </div>

              <div className="space-y-2 rounded-xl border border-[#BDE5D6] bg-[#F0FDF9] p-3 dark:border-emerald-500/30 dark:bg-emerald-500/5">
                <label className="block text-xs font-semibold text-[#065F46] dark:text-slate-300" htmlFor="recipe-ai-input">
                  Describe ingredients in Bangla, Banglish, or English
                </label>
                <textarea
                  id="recipe-ai-input"
                  value={aiDescription}
                  onChange={(e) => setAiDescription(e.target.value)}
                  maxLength={1000}
                  rows={2}
                  placeholder="1 ta alu, 1 ta tomato, 2 ta peyaj, 1 ta dim vaji"
                  className={`${field} w-full resize-y`}
                />
                <button
                  onClick={calculateWithAi}
                  disabled={calculating || !aiDescription.trim()}
                  className="flex items-center gap-1.5 rounded-lg bg-[#059669] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#047857] disabled:opacity-50"
                >
                  {calculating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  Calculate with Gemini
                </button>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#647871] dark:text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search ingredients (e.g. chal, dim, aloo)"
                  className={`${field} w-full pl-8`}
                />
                {matches.length > 0 && (
                  <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-[#DCE7E2] bg-white shadow-lg dark:border-[#223139] dark:bg-[#131C21] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    {matches.map((f) => (
                      <li key={f.id}>
                        <button
                          onClick={() => addIngredient(f)}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[#F4F8F6] dark:hover:bg-[#1A262D]"
                        >
                          <span className="truncate">{f.name}</span>
                          <span className="shrink-0 text-xs text-[#647871] dark:text-slate-400">
                            {f.servingSize} · {f.calories} kcal
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {ingredients.length > 0 && (
                <ul className="space-y-2">
                  {ingredients.map((i, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{i.name}</div>
                        <div className="text-xs text-[#647871] dark:text-slate-400">
                          × {i.servingSize} · {Math.round(i.calories * i.quantity)} kcal
                        </div>
                      </div>
                      <input
                        type="number"
                        min={0.1}
                        step={0.5}
                        value={i.quantity}
                        aria-label="Quantity"
                        onChange={(e) => {
                          const q = Number(e.target.value);
                          setIngredients((l) => l.map((x, j) => (j === idx ? { ...x, quantity: q > 0 ? q : 0.1 } : x)));
                        }}
                        className={`${field} w-20`}
                      />
                      <button
                        onClick={() => setIngredients((l) => l.filter((_, j) => j !== idx))}
                        aria-label="Remove ingredient"
                        className="rounded-lg p-1.5 text-[#647871] hover:bg-rose-50 hover:text-rose-500 dark:text-slate-400 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="space-y-1 text-xs font-semibold text-[#059669] dark:text-emerald-400">
                <p>Whole recipe: {Math.round(batchTotals.calories)} kcal · Protein {r1(batchTotals.protein)}g · Carbs {r1(batchTotals.carbs)}g · Fat {r1(batchTotals.fat)}g</p>
                <p>Per serving: {Math.round(totals.calories)} kcal · Protein {r1(totals.protein)}g · Carbs {r1(totals.carbs)}g · Fat {r1(totals.fat)}g</p>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={resetBuilder}
                  className="rounded-xl border border-[#DCE7E2] bg-white px-4 py-2 text-sm font-semibold text-[#4A5D57] hover:bg-[#E2EBE7] dark:border-[#1F2D35] dark:bg-[#131C21] dark:text-slate-300 dark:hover:bg-[#1A262D]"
                >
                  Cancel
                </button>
                <button
                  onClick={save}
                  disabled={saving}
                  className="flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save recipe
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-[#059669] dark:text-emerald-400" />
            </div>
          ) : recipes.length === 0 ? (
            <p className="py-4 text-center text-sm text-[#4A5D57] dark:text-slate-400">No recipes yet. Create your first home recipe above.</p>
          ) : (
            <ul className="space-y-3">
              {recipes.map((r) => (
                <li key={r.id} className="space-y-2 rounded-xl border border-[#DCE7E2] bg-[#F4F8F6]/60 p-3 dark:border-[#1F2D35] dark:bg-[#0E1519]/60">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold">{r.name}</h3>
                      <p className="text-xs text-[#4A5D57] dark:text-slate-400">
                        {Math.round(r.caloriesPerServing)} kcal · Protein {r.proteinPerServing}g · Carbs {r.carbsPerServing}g · Fat {r.fatPerServing}g per
                        serving · makes {r.servings}
                      </p>
                      <p className="truncate text-[11px] text-[#647871] dark:text-slate-500">
                        {r.ingredientsJson.map((i) => i.name.split(' (')[0]).join(', ')}
                      </p>
                    </div>
                    <button
                      onClick={() => remove(r)}
                      disabled={busyId === r.id}
                      aria-label="Delete recipe"
                      className="rounded-lg p-1.5 text-[#647871] hover:bg-rose-50 hover:text-rose-500 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={mealFor[r.id] ?? 'lunch'}
                      onChange={(e) => setMealFor((m) => ({ ...m, [r.id]: e.target.value }))}
                      className={field}
                      aria-label="Meal"
                    >
                      {MEALS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => logOne(r)}
                      disabled={busyId === r.id}
                      className="flex items-center gap-1.5 rounded-lg bg-[#059669] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-[#047857] disabled:opacity-50"
                    >
                      {busyId === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Log 1 serving
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
