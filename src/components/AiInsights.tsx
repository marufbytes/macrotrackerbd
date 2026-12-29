import { useState } from 'react';
import { HeartPulse, Loader2, ShoppingBasket, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import type { MealSuggestion, WeeklyCoach } from '../services/api';
import type { MacroTargets } from '../types';

interface Props {
  targetCalories: number;
  macroTargets: MacroTargets;
  /** Local YYYY-MM-DD */
  today: string;
}

const card =
  'rounded-2xl border border-[#D5E0DB] bg-white p-5 shadow-[0_2px_10px_rgba(15,31,28,0.05)] dark:border-[#223139] dark:bg-[#131C21]';
const title =
  'mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#4A5D57] dark:text-slate-400';
const primaryBtn =
  'flex items-center justify-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#047857] disabled:opacity-50';
const errBox =
  'mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400';

const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

export default function AiInsights({ targetCalories, macroTargets, today }: Props) {
  const [budget, setBudget] = useState('150');
  const [sugLoading, setSugLoading] = useState(false);
  const [sugError, setSugError] = useState('');
  const [suggestion, setSuggestion] = useState<MealSuggestion | null>(null);
  const [remaining, setRemaining] = useState<{ cal: number; protein: number } | null>(null);

  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState('');
  const [coach, setCoach] = useState<WeeklyCoach | null>(null);

  const suggest = async () => {
    const budgetBdt = Number(budget);
    if (!Number.isFinite(budgetBdt) || budgetBdt < 20) {
      setSugError('Enter a budget of at least 20 BDT.');
      return;
    }
    setSugLoading(true);
    setSugError('');
    try {
      // Use today's saved log so the remaining macros are accurate regardless of the date picked in the tracker.
      const { log } = await api.getLog(today);
      const eaten = log.meals.reduce(
        (s, m) => ({ cal: s.cal + m.calories * m.quantity, protein: s.protein + m.protein * m.quantity }),
        { cal: 0, protein: 0 },
      );
      const rem = {
        cal: Math.max(0, Math.round(targetCalories - eaten.cal)),
        protein: Math.max(0, Math.round(macroTargets.protein - eaten.protein)),
      };
      setRemaining(rem);
      setSuggestion(await api.suggestMeal({ remainingCalories: rem.cal, remainingProtein: rem.protein, budgetBdt }));
    } catch (e) {
      setSugError(errMsg(e));
    } finally {
      setSugLoading(false);
    }
  };

  const runCoach = async () => {
    setCoachLoading(true);
    setCoachError('');
    try {
      setCoach(await api.weeklyCoach(today));
    } catch (e) {
      setCoachError(errMsg(e));
    } finally {
      setCoachLoading(false);
    }
  };

  const checklistTotal = suggestion?.bazarChecklist.reduce((s, i) => s + i.costBdt, 0) ?? 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Budget Meal Suggester */}
      <div className={card}>
        <h3 className={title}>
          <ShoppingBasket className="h-4 w-4" /> Budget Meal Suggester with Gemini
        </h3>
        <p className="mb-3 text-xs text-[#4A5D57] dark:text-slate-400">
          Meal ideas that fit your budget and today's remaining calories and protein.
        </p>
        <div className="flex gap-2">
          <label className="flex flex-1 items-center gap-2 rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] px-3 py-2 text-sm focus-within:border-[#059669] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:focus-within:border-emerald-500">
            <span className="font-semibold text-[#4A5D57] dark:text-slate-400">৳</span>
            <input
              type="number"
              min={20}
              step={10}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !sugLoading && suggest()}
              aria-label="Budget in BDT"
              className="w-full bg-transparent focus:outline-none"
            />
            <span className="text-xs text-[#647871] dark:text-slate-400">BDT</span>
          </label>
          <button onClick={suggest} disabled={sugLoading} className={primaryBtn}>
            {sugLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Suggest
          </button>
        </div>

        {sugError && <p className={errBox}>{sugError}</p>}

        {suggestion && (
          <div className="mt-4 space-y-3">
            {remaining && (
              <p className="text-xs text-[#4A5D57] dark:text-slate-400">
                Remaining today: {remaining.cal} kcal · {remaining.protein} g protein
              </p>
            )}
            {suggestion.meals.length === 0 && <p className="text-sm text-[#4A5D57] dark:text-slate-400">No suggestions returned. Try a different budget.</p>}
            {suggestion.meals.map((m, i) => (
              <div
                key={i}
                className="rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] p-3 dark:border-[#1F2D35] dark:bg-[#0E1519]"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold">{m.name}</h4>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                    ৳{m.costBdt}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#4A5D57] dark:text-slate-400">{m.description}</p>
                <p className="mt-1 text-xs font-semibold text-[#059669] dark:text-emerald-400">
                  {m.calories} kcal · {m.protein} g protein
                </p>
                {m.ingredients.length > 0 && (
                  <p className="mt-1 text-xs text-[#4A5D57] dark:text-slate-400">{m.ingredients.join(', ')}</p>
                )}
              </div>
            ))}

            {suggestion.bazarChecklist.length > 0 && (
              <div>
                <h4 className="mb-1 text-xs font-bold uppercase tracking-wider text-[#4A5D57] dark:text-slate-400">
                  Bazar checklist
                </h4>
                <ul className="divide-y divide-[#DCE7E2] rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] text-sm dark:divide-[#1F2D35] dark:border-[#1F2D35] dark:bg-[#0E1519]">
                  {suggestion.bazarChecklist.map((b, i) => (
                    <li key={i} className="flex items-center justify-between gap-2 px-3 py-2">
                      <label className="flex min-w-0 items-center gap-2">
                        <input type="checkbox" className="h-4 w-4 accent-[#059669]" />
                        <span className="truncate">
                          {b.item} <span className="text-xs text-[#647871] dark:text-slate-400">· {b.quantity}</span>
                        </span>
                      </label>
                      <span className="shrink-0 text-xs font-semibold text-[#4A5D57] dark:text-slate-400">~৳{b.costBdt}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-right text-xs font-semibold text-[#4A5D57] dark:text-slate-400">
                  Approx. total ৳{checklistTotal}
                </p>
              </div>
            )}
            {suggestion.note && <p className="text-xs italic text-[#4A5D57] dark:text-slate-400">{suggestion.note}</p>}
            <p className="text-[11px] text-[#647871] dark:text-slate-500">Prices are rough estimates and vary by area.</p>
          </div>
        )}
      </div>

      {/* Weekly Gemini Coach */}
      <div className={card}>
        <h3 className={title}>
          <HeartPulse className="h-4 w-4" /> Weekly Coach from Gemini
        </h3>
        <p className="mb-3 text-xs text-[#4A5D57] dark:text-slate-400">
          Habit tips based on what you actually ate over the last 7 days.
        </p>
        <button onClick={runCoach} disabled={coachLoading} className={primaryBtn}>
          {coachLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {coach ? 'Refresh check-in' : 'Get my weekly check-in'}
        </button>

        {coachError && <p className={errBox}>{coachError}</p>}

        {coach && (
          <div className="mt-4 space-y-3">
            {coach.summary && <p className="text-sm text-[#4A5D57] dark:text-slate-300">{coach.summary}</p>}
            {coach.tips.map((t, i) => (
              <div
                key={i}
                className="rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] p-3 dark:border-[#1F2D35] dark:bg-[#0E1519]"
              >
                <h4 className="flex items-center gap-2 text-sm font-bold">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#059669] text-[11px] text-white">
                    {i + 1}
                  </span>
                  {t.title}
                </h4>
                {t.insight && <p className="mt-1 text-xs text-[#4A5D57] dark:text-slate-400">{t.insight}</p>}
                <p className="mt-1 text-xs font-semibold text-[#059669] dark:text-emerald-400">→ {t.action}</p>
              </div>
            ))}
            <p className="text-[11px] text-[#647871] dark:text-slate-500">Based on {coach.loggedDays} logged day(s) this week.</p>
          </div>
        )}
      </div>
    </div>
  );
}
