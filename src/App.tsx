import { useCallback, useEffect, useMemo, useState } from 'react';
import { Apple, Coffee, Moon, Sun, Utensils } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Food, MealKey, MealLog, UserProfile } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import { calcMetrics } from './utils/health';
import { dayTotals, emptyMealLog, sumTotals, todayKey } from './utils/nutrition';
import Header from './components/Header';
import ProfileForm from './components/ProfileForm';
import MetricsCard from './components/MetricsCard';
import WaterTracker from './components/WaterTracker';
import MacroCharts from './components/MacroCharts';
import MealSection from './components/MealSection';
import FoodSearchModal from './components/FoodSearchModal';

const DEFAULT_PROFILE: UserProfile = {
  age: 28,
  gender: 'male',
  activityLevel: 1.55,
  goal: 'maintain',
  heightUnit: 'cm',
  weightUnit: 'kg',
  heightCm: 170,
  heightFt: 5,
  heightIn: 7,
  weightValue: 70,
};

interface DayState {
  date: string;
  meals: MealLog;
  waterMl: number;
}

const freshDay = (): DayState => ({ date: todayKey(), meals: emptyMealLog(), waterMl: 0 });

const MEAL_SLOTS: { key: MealKey; label: string; icon: LucideIcon }[] = [
  { key: 'breakfast', label: 'Breakfast', icon: Coffee },
  { key: 'lunch', label: 'Lunch', icon: Sun },
  { key: 'dinner', label: 'Dinner', icon: Moon },
  { key: 'snacks', label: 'Snacks', icon: Apple },
];

export default function App() {
  const [isDark, setIsDark] = useLocalStorage<boolean>('mt_dark', true);
  const [profile, setProfile] = useLocalStorage<UserProfile>('mt_profile', DEFAULT_PROFILE);
  const [day, setDay] = useLocalStorage<DayState>('mt_day', freshDay());
  const [modalMeal, setModalMeal] = useState<MealKey | null>(null);

  // Start a clean log automatically when the date changes.
  useEffect(() => {
    if (day.date !== todayKey()) setDay(freshDay());
  }, [day.date, setDay]);

  const metrics = useMemo(() => calcMetrics(profile), [profile]);
  const totals = useMemo(() => dayTotals(day.meals), [day.meals]);
  const mealCalories = useMemo(
    () => MEAL_SLOTS.map((s) => ({ name: s.label, calories: Math.round(sumTotals(day.meals[s.key]).calories) })),
    [day.meals],
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => setProfile((p) => ({ ...p, ...patch })),
    [setProfile],
  );

  const addFood = (food: Food) => {
    if (!modalMeal) return;
    const slot = modalMeal;
    const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setDay((d) => ({ ...d, meals: { ...d.meals, [slot]: [...d.meals[slot], { logId, food, servings: 1 }] } }));
    setModalMeal(null);
  };

  const setServings = (slot: MealKey, logId: string, servings: number) =>
    setDay((d) => ({
      ...d,
      meals: {
        ...d.meals,
        [slot]: d.meals[slot].map((i) => (i.logId === logId ? { ...i, servings: Math.max(0.05, servings) } : i)),
      },
    }));

  const removeFood = (slot: MealKey, logId: string) =>
    setDay((d) => ({ ...d, meals: { ...d.meals, [slot]: d.meals[slot].filter((i) => i.logId !== logId) } }));

  const addWater = (ml: number) => setDay((d) => ({ ...d, waterMl: Math.max(0, d.waterMl + ml) }));

  const modalLabel = MEAL_SLOTS.find((s) => s.key === modalMeal)?.label ?? '';
  const closeModal = useCallback(() => setModalMeal(null), []);

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 font-sans text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
        <Header
          isDark={isDark}
          onToggleTheme={() => setIsDark((v) => !v)}
          onResetDay={() => setDay(freshDay())}
        />

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Profile + metrics */}
            <div className="space-y-6 lg:col-span-4">
              <ProfileForm profile={profile} onChange={updateProfile} />
              <MetricsCard metrics={metrics} />
              <WaterTracker
                waterMl={day.waterMl}
                targetMl={metrics.waterTargetMl}
                onAdd={addWater}
                onReset={() => setDay((d) => ({ ...d, waterMl: 0 }))}
              />
            </div>

            {/* Tracking */}
            <div className="space-y-6 lg:col-span-8">
              <MacroCharts
                totals={totals}
                targetCalories={metrics.targetCalories}
                targets={metrics.macros}
                mealCalories={mealCalories}
                isDark={isDark}
              />
              <section className="space-y-4">
                <h2 className="flex items-center gap-2 border-b border-slate-200 pb-2 text-lg font-bold dark:border-slate-800">
                  <Utensils className="h-5 w-5 text-indigo-500" /> Meal Log
                </h2>
                {MEAL_SLOTS.map((s) => (
                  <MealSection
                    key={s.key}
                    label={s.label}
                    icon={s.icon}
                    items={day.meals[s.key]}
                    onAdd={() => setModalMeal(s.key)}
                    onSetServings={(id, v) => setServings(s.key, id, v)}
                    onRemove={(id) => removeFood(s.key, id)}
                  />
                ))}
              </section>
            </div>
          </div>
        </main>

        <FoodSearchModal open={modalMeal !== null} mealLabel={modalLabel} onClose={closeModal} onSelect={addFood} />
      </div>
    </div>
  );
}
