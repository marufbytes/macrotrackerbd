import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Apple, BarChart3, BookOpen, CalendarDays, Coffee, Copy, Loader2, Moon, RotateCcw, Sun, User, Utensils } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Food, MealKey, MealLog, UserProfile } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import { calcMetrics, getHeightCm, getWeightKg } from './utils/health';
import { dayTotals, emptyMealLog, sumTotals, todayKey } from './utils/nutrition';
import { fromServerLog, fromServerProfile, isValidProfile, toServerProfile } from './utils/serverMapping';
import { UNAUTHORIZED_EVENT, api, clearSession, getStoredUser, saveSession } from './services/api';
import type { AuthUser } from './services/api';
import Header from './components/Header';
import ProfileModal from './components/ProfileModal';
import ChangePasswordModal from './components/ChangePasswordModal';
import GuestPrompt from './components/GuestPrompt';
import MetricsCard from './components/MetricsCard';
import DailyTargetCard from './components/DailyTargetCard';
import WaterTracker from './components/WaterTracker';
import MacroCharts from './components/MacroCharts';
import MealSection from './components/MealSection';
import FoodSearchModal from './components/FoodSearchModal';
import AuthModal from './components/AuthModal';
import ProgressView from './components/ProgressView';
import AiQuickLogInline from './components/AiQuickLog';
import RecipesModal from './components/RecipesModal';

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

const freshDay = (date = todayKey()): DayState => ({ date, meals: emptyMealLog(), waterMl: 0 });

const MEAL_SLOTS: { key: MealKey; label: string; icon: LucideIcon }[] = [
  { key: 'breakfast', label: 'Breakfast', icon: Coffee },
  { key: 'lunch', label: 'Lunch', icon: Sun },
  { key: 'dinner', label: 'Dinner', icon: Moon },
  { key: 'snacks', label: 'Snacks - Day', icon: Apple },
  { key: 'snacks_night', label: 'Snacks - Night', icon: Moon },
];

type Tab = 'tracker' | 'progress';

const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

/** The calendar day before a YYYY-MM-DD key (local time, DST-safe). */
const previousDay = (key: string): string => {
  const [y, m, d] = key.split('-').map(Number);
  const prev = new Date(y, m - 1, d - 1);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${prev.getFullYear()}-${p(prev.getMonth() + 1)}-${p(prev.getDate())}`;
};

export default function App() {
  const [isDark, setIsDark] = useLocalStorage<boolean>('mt_dark', true);
  const [modalMeal, setModalMeal] = useState<MealKey | null>(null);
  const [stagedFoods, setStagedFoods] = useState<{ food: Food; quantity: number }[]>([]);
  const [mealCollapseTick, setMealCollapseTick] = useState(0);
  const [tab, setTab] = useState<Tab>('tracker');

  // Auth
  const [user, setUser] = useState<AuthUser | null>(getStoredUser);
  const [authOpen, setAuthOpen] = useState(false);
  const [syncError, setSyncError] = useState('');

  // Guest data lives in memory only (nothing is saved); account data comes from the server.
  const [guestProfile, setGuestProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [guestDay, setGuestDay] = useState<DayState>(() => freshDay());
  const [guestPromptOpen, setGuestPromptOpen] = useState(false);
  const [accountProfile, setAccountProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [profileReady, setProfileReady] = useState(false);
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [serverDay, setServerDay] = useState<DayState>(() => freshDay());
  const [dayLoading, setDayLoading] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [streak, setStreak] = useState(0);
  const [recipesOpen, setRecipesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [copying, setCopying] = useState(false);

  const profile = user ? accountProfile : guestProfile;
  const setProfile = user ? setAccountProfile : setGuestProfile;
  const rawDay = user ? serverDay : guestDay;
  const day = { ...rawDay, meals: { ...emptyMealLog(), ...rawDay.meals } };
  const setDay = user ? setServerDay : setGuestDay;

  const lastSyncedProfile = useRef('');
  const pendingIds = useRef(new Map<string, Promise<string>>());
  const qtyTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const waterTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const metrics = useMemo(() => calcMetrics(profile), [profile]);
  const totals = useMemo(() => dayTotals(day.meals), [day.meals]);
  const mealCalories = useMemo(
    () => MEAL_SLOTS.map((s) => ({ name: s.label, calories: Math.round(sumTotals(day.meals[s.key]).calories) })),
    [day.meals],
  );

  // Guest mode: start a clean log automatically when the date changes.
  useEffect(() => {
    if (!user && guestDay.date !== todayKey()) setGuestDay(freshDay());
  }, [user, guestDay.date, setGuestDay]);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    setTab('tracker');
    setSelectedDate(todayKey());
    setServerDay(freshDay());
    setAccountProfile(DEFAULT_PROFILE);
    setProfileReady(false);
    setSyncError('');
  }, []);

  // Token rejected by the server (expired etc.)
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  const handleAuthenticated = (token: string, u: AuthUser) => {
    saveSession(token, u);
    setSelectedDate(todayKey());
    setUser(u);
    setAuthOpen(false);
    setSyncError('');
  };

  // Load account profile on login (seed it from the guest profile if none saved yet).
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setProfileReady(false);
    api
      .getProfile()
      .then(({ profile: sp }) => {
        if (cancelled) return;
        const next = sp ? fromServerProfile(sp, guestProfile) : guestProfile;
        lastSyncedProfile.current = JSON.stringify(next);
        setAccountProfile(next);
        setProfileReady(true);
        if (!sp && isValidProfile(next)) {
          api.saveProfile(toServerProfile(next, calcMetrics(next).targetCalories)).catch((e) => setSyncError(errMsg(e)));
        }
      })
      .catch((e) => !cancelled && setSyncError(errMsg(e)));
    return () => {
      cancelled = true;
    };
    // guestProfile is only a seed at login time
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Debounced profile save.
  useEffect(() => {
    if (!user || !profileReady) return;
    const key = JSON.stringify(accountProfile);
    if (key === lastSyncedProfile.current || !isValidProfile(accountProfile)) return;
    const t = setTimeout(() => {
      api
        .saveProfile(toServerProfile(accountProfile, calcMetrics(accountProfile).targetCalories))
        .then(() => {
          lastSyncedProfile.current = key;
        })
        .catch((e) => setSyncError(errMsg(e)));
    }, 800);
    return () => clearTimeout(t);
  }, [user, profileReady, accountProfile]);

  // Load the selected day's log.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setDayLoading(true);
    api
      .getLog(selectedDate)
      .then(({ log }) => {
        if (cancelled) return;
        pendingIds.current.clear();
        setServerDay(fromServerLog(log));
        setSyncError('');
      })
      .catch((e) => !cancelled && setSyncError(errMsg(e)))
      .finally(() => !cancelled && setDayLoading(false));
    return () => {
      cancelled = true;
    };
  }, [user, selectedDate, reloadTick]);

  const mealCount = MEAL_SLOTS.reduce((n, s) => n + day.meals[s.key].length, 0);

  // Logging streak (debounced so it follows meals being added/removed once they are saved).
  useEffect(() => {
    if (!user) {
      setStreak(0);
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      api
        .getStreak()
        .then((r) => !cancelled && setStreak(r.streak))
        .catch(() => undefined);
    }, 1200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [user, mealCount, reloadTick]);

  const syncFailed = (e: unknown) => {
    setSyncError(errMsg(e));
    setReloadTick((n) => n + 1);
  };

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => setProfile((p) => ({ ...p, ...patch })),
    [setProfile],
  );

  /** Resolve a temporary client id to the persisted meal id. */
  const resolveId = (logId: string): Promise<string> => pendingIds.current.get(logId) ?? Promise.resolve(logId);

  const stageFood = (food: Food) => setStagedFoods((items) => {
    const existing = items.find((item) => item.food.id === food.id);
    return existing ? items.map((item) => item.food.id === food.id ? { ...item, quantity: item.quantity + 1 } : item) : [...items, { food, quantity: 1 }];
  });

  const addFood = () => {
    if (!modalMeal) return;
    const slot = modalMeal;
    const selected = stagedFoods;
    if (!selected.length) return;
    const rows = selected.map(({ food, quantity }, index) => ({
      logId: `log_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 7)}`, food, servings: quantity,
    }));
    setDay((d) => ({ ...d, meals: { ...d.meals, [slot]: [...d.meals[slot], ...rows] } }));
    setMealCollapseTick((n) => n + 1);
    setStagedFoods([]);
    setModalMeal(null);

    if (!user && sessionStorage.getItem('guest_login_prompt_shown') !== 'true') {
      sessionStorage.setItem('guest_login_prompt_shown', 'true');
      setGuestPromptOpen(true);
    }

    if (user) {
      const date = selectedDate;
      const batch = api.addMeals(date, rows.map(({ food, servings }) => ({ mealType: slot, foodName: food.name, calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat, quantity: servings })));
      rows.forEach((row, index) => pendingIds.current.set(row.logId, batch.then(({ addedIds }) => addedIds[index] ?? row.logId)));
      batch.then(({ addedIds }) => {
        setServerDay((d) => d.date !== date ? d : { ...d, meals: { ...d.meals, [slot]: d.meals[slot].map((item) => { const index = rows.findIndex((row) => row.logId === item.logId); return index < 0 ? item : { ...item, logId: addedIds[index] ?? item.logId }; }) } });
        rows.forEach((row) => pendingIds.current.delete(row.logId));
      }).catch((error) => {
        rows.forEach((row) => pendingIds.current.delete(row.logId));
        syncFailed(error);
      });
    }
  };

  const setServings = (slot: MealKey, logId: string, servings: number) => {
    const value = Math.max(0.05, servings);
    setDay((d) => ({
      ...d,
      meals: { ...d.meals, [slot]: d.meals[slot].map((i) => (i.logId === logId ? { ...i, servings: value } : i)) },
    }));
    if (user) {
      const timers = qtyTimers.current;
      clearTimeout(timers.get(logId));
      timers.set(
        logId,
        setTimeout(() => {
          timers.delete(logId);
          resolveId(logId)
            .then((id) => api.setMealQuantity(id, value))
            .catch(syncFailed);
        }, 500),
      );
    }
  };

  const removeFood = (slot: MealKey, logId: string) => {
    setDay((d) => ({ ...d, meals: { ...d.meals, [slot]: d.meals[slot].filter((i) => i.logId !== logId) } }));
    if (user) {
      clearTimeout(qtyTimers.current.get(logId));
      qtyTimers.current.delete(logId);
      resolveId(logId)
        .then((id) => api.deleteMeal(id))
        .catch(syncFailed);
    }
  };

  const setWater = (ml: number) => {
    const next = Math.max(0, ml);
    setDay((d) => ({ ...d, waterMl: next }));
    if (user) {
      const date = selectedDate;
      if (waterTimer.current) clearTimeout(waterTimer.current);
      waterTimer.current = setTimeout(() => {
        api.setWater(date, next).catch(syncFailed);
      }, 500);
    }
  };

  const clearDay = () => {
    if (!user) {
      setGuestDay(freshDay());
      return;
    }
    if (!window.confirm(`Clear all meals and water for ${selectedDate}?`)) return;
    const ids = MEAL_SLOTS.flatMap((s) => day.meals[s.key].map((i) => i.logId));
    setServerDay(freshDay(selectedDate));
    Promise.all([
      ...ids.map((id) => resolveId(id).then((real) => api.deleteMeal(real))),
      api.setWater(selectedDate, 0),
    ]).catch(syncFailed);
  };

  const copyYesterday = async () => {
    if (!user || copying) return;
    const from = previousDay(selectedDate);
    setCopying(true);
    try {
      const { log } = await api.getLog(from);
      if (log.meals.length === 0) {
        setSyncError(`Nothing was logged on ${from} to copy.`);
        return;
      }
      if (mealCount > 0 && !window.confirm(`Add ${log.meals.length} meal(s) from ${from} to ${selectedDate}?`)) return;
      for (const m of log.meals) {
        await api.addMeal(selectedDate, {
          mealType: m.mealType,
          foodName: m.foodName,
          calories: m.calories,
          protein: m.protein,
          carbs: m.carbs,
          fat: m.fat,
          quantity: m.quantity,
        });
      }
      setSyncError('');
    } catch (e) {
      setSyncError(errMsg(e));
    } finally {
      setCopying(false);
      setReloadTick((n) => n + 1);
    }
  };

  const modalLabel = MEAL_SLOTS.find((s) => s.key === modalMeal)?.label ?? '';
  const closeModal = useCallback(() => { setModalMeal(null); setStagedFoods([]); }, []);
  const openAuth = useCallback(() => setAuthOpen(true), []);

  const tabCls = (t: Tab) =>
    `flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
      tab === t
        ? 'bg-indigo-600 text-white shadow'
        : 'text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800'
    }`;

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 font-sans text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
        <Header
          isDark={isDark}
          onToggleTheme={() => setIsDark((v) => !v)}
          user={user}
          onLoginClick={openAuth}
          onLogout={logout}
          streak={streak}
        />

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
                <button className={tabCls('tracker')} onClick={() => setTab('tracker')}>
                  <Utensils className="h-4 w-4" /> Tracker
                </button>
                <button className={tabCls('progress')} onClick={() => setTab('progress')}>
                  <BarChart3 className="h-4 w-4" /> Progress
                </button>
              <button
                onClick={() => setProfileOpen(true)}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <User className="h-4 w-4 text-indigo-500" /> Profile
              </button>
            </div>

            {tab === 'tracker' && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
                <button
                  onClick={() => setRecipesOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <BookOpen className="h-4 w-4 text-indigo-500" /> My Recipes
                </button>
                <button
                  onClick={copyYesterday}
                  disabled={!user || copying || dayLoading}
                  title="Copy all meals from the previous day to the selected date"
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {copying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4 text-indigo-500" />} Copy Yesterday
                </button>
                <button onClick={clearDay} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-400">
                  <RotateCcw className="h-4 w-4" /> Clear Day
                </button>
                {dayLoading && <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />}
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold dark:border-slate-800 dark:bg-slate-900">
                  <CalendarDays className="h-4 w-4 text-indigo-500" />
                  <input
                    type="date"
                    value={selectedDate}
                    max={todayKey()}
                    onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                    className="bg-transparent text-sm font-semibold focus:outline-none dark:[color-scheme:dark]"
                  />
                </label>
                {selectedDate !== todayKey() && (
                  <button
                    onClick={() => setSelectedDate(todayKey())}
                    className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    Today
                  </button>
                )}
              </div>
            )}
          </div>

          {syncError && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              <span>{syncError}</span>
              <button onClick={() => setSyncError('')} className="text-xs underline">
                Dismiss
              </button>
            </div>
          )}

          {tab === 'progress' ? (
            <ProgressView
              loggedIn={!!user}
              isDark={isDark}
              targetCalories={metrics.targetCalories}
              macroTargets={metrics.macros}
              report={{
                name: user?.name ?? '',
                age: profile.age,
                gender: profile.gender,
                heightCm: getHeightCm(profile),
                weightKg: getWeightKg(profile),
                goal: profile.goal,
                targetCalories: metrics.targetCalories,
                macroTargets: metrics.macros,
              }}
              onLoginClick={openAuth}
            />
          ) : (
            <div className={`space-y-6 transition-opacity ${dayLoading ? 'opacity-60' : ''}`}>
              <MacroCharts
                totals={totals}
                targetCalories={metrics.targetCalories}
                targets={metrics.macros}
                mealCalories={mealCalories}
                isDark={isDark}
              />
              <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-3">
                <MetricsCard metrics={metrics} />
                <DailyTargetCard metrics={metrics} profile={profile} onChange={updateProfile} />
                <WaterTracker
                  waterMl={day.waterMl}
                  targetMl={metrics.waterTargetMl}
                  isCustom={profile.customWaterMl != null}
                  onSaveTarget={(target) => updateProfile({ customWaterMl: target })}
                  onAdd={(ml) => setWater(day.waterMl + ml)}
                  onReset={() => setWater(0)}
                />
              </div>
              <section className="space-y-4">
                  <h2 className="flex items-center gap-2 border-b border-slate-200 pb-2 text-lg font-bold dark:border-slate-800">
                    <Utensils className="h-5 w-5 text-indigo-500" /> Meal Log
                    {user && <span className="text-sm font-medium text-slate-400">({selectedDate})</span>}
                  </h2>
                  <AiQuickLogInline
                    loggedIn={!!user}
                    date={selectedDate}
                    onLoginClick={openAuth}
                    onLogged={() => setReloadTick((n) => n + 1)}
                  />
                  <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-3">
                  {MEAL_SLOTS.slice(0, 3).map((s) => (
                    <MealSection
                      key={s.key}
                      label={s.label}
                      icon={s.icon}
                      items={day.meals[s.key]}
                      onAdd={() => { setStagedFoods([]); setModalMeal(s.key); }}
                      collapseTick={mealCollapseTick}
                      onSetServings={(id, v) => setServings(s.key, id, v)}
                      onRemove={(id) => removeFood(s.key, id)}
                    />
                  ))}
                  </div>
                  <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                  {MEAL_SLOTS.slice(3).map((s) => (
                    <MealSection key={s.key} label={s.label} icon={s.icon} items={day.meals[s.key]} onAdd={() => { setStagedFoods([]); setModalMeal(s.key); }} collapseTick={mealCollapseTick} onSetServings={(id, v) => setServings(s.key, id, v)} onRemove={(id) => removeFood(s.key, id)} />
                  ))}
                  </div>
              </section>
            </div>
          )}
        </main>

        <FoodSearchModal open={modalMeal !== null} mealLabel={modalLabel} onClose={closeModal} onSelect={stageFood} staged={stagedFoods} onStage={stageFood} onSetQuantity={(id, quantity) => setStagedFoods((items) => quantity <= 0 ? items.filter((item) => item.food.id !== id) : items.map((item) => item.food.id === id ? { ...item, quantity } : item))} onCommit={addFood} totalCalories={stagedFoods.reduce((sum, item) => sum + item.food.calories * item.quantity, 0)} />
        {guestPromptOpen && (
          <GuestPrompt
            onLogin={() => {
              setGuestPromptOpen(false);
              openAuth();
            }}
            onClose={() => setGuestPromptOpen(false)}
          />
        )}
        {profileOpen && (
          <ProfileModal profile={profile} name={user?.name ?? 'Guest'} email={user?.email} onSave={updateProfile} onClose={() => setProfileOpen(false)} onChangePassword={() => setChangePasswordOpen(true)} />
        )}
        {changePasswordOpen && user && <ChangePasswordModal email={user.email} onClose={() => setChangePasswordOpen(false)} />}
        <RecipesModal
          open={recipesOpen}
          date={selectedDate}
          onClose={() => setRecipesOpen(false)}
          onLogged={() => setReloadTick((n) => n + 1)}
        />
        <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={handleAuthenticated} />
      </div>
    </div>
  );
}
