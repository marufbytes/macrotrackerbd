import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Apple, BarChart3, BookOpen, CalendarDays, Coffee, Copy, HelpCircle, Info, Loader2, Moon, RotateCcw, Sun, User, Utensils } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Food, MealKey, MealLog, UserProfile } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import { calcMetrics, getHeightCm, getWeightKg, GOALS } from './utils/health';
import { dayTotals, emptyMealLog, sumTotals, todayKey } from './utils/nutrition';
import { fromServerLog, fromServerProfile, isValidProfile, toServerProfile } from './utils/serverMapping';
import { UNAUTHORIZED_EVENT, api, clearSession, getStoredUser, getToken, saveSession } from './services/api';
import type { AuthUser } from './services/api';
import type { CustomFoodRecord, MacroMealSuggestion, ProgressData } from './services/api';
import Header from './components/Header';
import ProfileModal from './components/ProfileModal';
import UserGuideModal from './components/UserGuideModal';
import AboutModal from './components/AboutModal';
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
import { createDemoShowcase, demoProgressData } from './utils/demoData';
import type { DemoShowcase } from './utils/demoData';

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

const MEAL_SLOTS: { key: MealKey; label: string; icon: LucideIcon; badgeClass: string }[] = [
  { key: 'breakfast', label: 'Breakfast', icon: Coffee, badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400' },
  { key: 'lunch', label: 'Lunch', icon: Sun, badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' },
  { key: 'dinner', label: 'Dinner', icon: Moon, badgeClass: 'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-400' },
  { key: 'snacks', label: 'Snacks - Day', icon: Apple, badgeClass: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400' },
  { key: 'snacks_night', label: 'Snacks - Night', icon: Moon, badgeClass: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400' },
];

type Tab = 'tracker' | 'progress';

const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

const customRecordToFood = (record: CustomFoodRecord): Food => ({
  id: record.id,
  name: record.name,
  category: 'Custom foods',
  servingSize: record.servingLabel,
  servingWeightGrams: record.servingGrams,
  unit: /ml/i.test(record.servingLabel) ? 'ml' : 'g',
  calories: record.calories,
  protein: record.protein,
  carbs: record.carbs,
  fat: record.fat,
  source: 'custom',
});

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

  // Guest profile persists across reloads/midnight; guest logs are ephemeral unless demo data is active.
  const [guestProfile, setGuestProfile] = useLocalStorage<UserProfile>('macrotracker_profile', DEFAULT_PROFILE);
  const [guestAvatarUrl, setGuestAvatarUrl] = useLocalStorage<string | null>('mt_guest_avatar', null);
  const [guestCoverUrl, setGuestCoverUrl] = useLocalStorage<string | null>('mt_guest_cover', null);
  const [guestDay, setGuestDay] = useState<DayState>(() => freshDay());
  const [demoShowcase, setDemoShowcase] = useLocalStorage<DemoShowcase | null>('mt_demo_showcase', null);
  const [guestCustomFoods, setGuestCustomFoods] = useLocalStorage<Food[]>('mt_guest_custom_foods', []);
  const [accountCustomFoods, setAccountCustomFoods] = useState<Food[]>([]);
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
  const [guideOpen, setGuideOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [copying, setCopying] = useState(false);

  const profile = user ? accountProfile : guestProfile;
  const setProfile = user ? setAccountProfile : setGuestProfile;
  const demoActive = !user && demoShowcase !== null;
  const rawDay = user
    ? serverDay
    : demoActive
      ? demoShowcase.days.find((entry) => entry.date === selectedDate) ?? freshDay(selectedDate)
      : guestDay;
  const day = { ...rawDay, meals: { ...emptyMealLog(), ...rawDay.meals } };
  const setDay = (update: (current: DayState) => DayState) => {
    if (user) { setServerDay(update); return; }
    if (!demoActive || !demoShowcase) { setGuestDay(update); return; }
    setDemoShowcase((current) => {
      if (!current) return current;
      const previous = current.days.find((entry) => entry.date === selectedDate) ?? freshDay(selectedDate);
      const updated = update(previous);
      return { ...current, days: [...current.days.filter((entry) => entry.date !== selectedDate), updated].sort((a, b) => a.date.localeCompare(b.date)) };
    });
  };
  const customFoods = user ? accountCustomFoods : guestCustomFoods;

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
  const demoCharts = useMemo<ProgressData | null>(() => demoShowcase ? demoProgressData(demoShowcase) : null, [demoShowcase]);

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

  // Show the Quick Start Guide once on a user's first login/signup on this browser.
  useEffect(() => {
    if (!user?.id) return;
    try {
      if (!localStorage.getItem(`macrotracker_guide_seen_${user.id}`)) setGuideOpen(true);
    } catch {
      /* storage unavailable */
    }
  }, [user?.id]);

  const closeGuide = useCallback(() => {
    setGuideOpen(false);
    if (!user?.id) return;
    try {
      localStorage.setItem(`macrotracker_guide_seen_${user.id}`, 'true');
    } catch {
      /* storage unavailable */
    }
  }, [user?.id]);

  // Token rejected by the server (expired etc.)
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  const handleAuthenticated = (token: string, u: AuthUser) => {
    setDemoShowcase(null);
    setGuestDay(freshDay());
    saveSession(token, u);
    setSelectedDate(todayKey());
    setUser(u);
    setAuthOpen(false);
    setSyncError('');
  };

  const saveAccountProfile = useCallback((next: UserProfile) => {
    const key = JSON.stringify(next);
    if (key === lastSyncedProfile.current || !isValidProfile(next)) return;
    api
      .saveProfile(toServerProfile(next, calcMetrics(next).targetCalories))
      .then(() => {
        lastSyncedProfile.current = key;
      })
      .catch((e) => setSyncError(errMsg(e)));
  }, []);

  // Load account profile on login (seed it from the guest profile if none saved yet).
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setProfileReady(false);
    api
      .getProfile()
      .then(({ profile: sp, user: profileUser }) => {
        if (cancelled) return;
        if (profileUser) setUser((current) => {
          if (!current) return current;
          const enriched = { ...current, ...profileUser };
          const token = getToken();
          if (token) saveSession(token, enriched);
          return enriched;
        });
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

  // Fallback debounced sync if profile state changes after hydration.
  useEffect(() => {
    if (!user || !profileReady) return;
    const key = JSON.stringify(accountProfile);
    if (key === lastSyncedProfile.current || !isValidProfile(accountProfile)) return;
    const t = setTimeout(() => saveAccountProfile(accountProfile), 400);
    return () => clearTimeout(t);
  }, [user, profileReady, accountProfile, saveAccountProfile]);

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

  useEffect(() => {
    if (!user) { setAccountCustomFoods([]); return; }
    let cancelled = false;
    api.getCustomFoods()
      .then(({ foods }) => !cancelled && setAccountCustomFoods(foods.map(customRecordToFood)))
      .catch((error) => !cancelled && setSyncError(errMsg(error)));
    return () => { cancelled = true; };
  }, [user?.id]);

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
    (patch: Partial<UserProfile>) => {
      const next = { ...profile, ...patch };
      setProfile(next);
      if (user && profileReady) saveAccountProfile(next);
    },
    [profile, setProfile, user, profileReady, saveAccountProfile],
  );

  const updateProfilePhoto = async (kind: 'avatarUrl' | 'coverUrl', value: string | null) => {
    if (!user) {
      if (kind === 'avatarUrl') setGuestAvatarUrl(value);
      else setGuestCoverUrl(value);
      return;
    }
    const updated = await api.saveProfilePhotos({ [kind]: value });
    setUser((current) => {
      if (!current) return current;
      const enriched = { ...current, ...updated.user };
      const token = getToken();
      if (token) saveSession(token, enriched);
      return enriched;
    });
  };

  const exploreDemo = () => {
    if (user) return;
    const showcase = createDemoShowcase(getWeightKg(guestProfile));
    setDemoShowcase(showcase);
    setGuestDay(showcase.days[showcase.days.length - 1] ?? freshDay());
    setSelectedDate(todayKey());
    setTab('tracker');
    setAuthOpen(false);
  };

  const clearDemo = () => {
    setDemoShowcase(null);
    setGuestDay(freshDay());
    setSelectedDate(todayKey());
  };

  const createCustomFood = async (food: Omit<Food, 'id' | 'category' | 'source'>) => {
    if (user) {
      const { food: saved } = await api.createCustomFood({
        name: food.name, servingLabel: food.servingSize, servingGrams: food.servingWeightGrams,
        calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat,
      });
      setAccountCustomFoods((items) => [customRecordToFood(saved), ...items]);
      return;
    }
    const localFood: Food = { ...food, id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, category: 'Custom foods', source: 'custom' };
    setGuestCustomFoods((items) => [localFood, ...items]);
  };

  const logSuggestedMeal = (suggestion: MacroMealSuggestion) => {
    const mealTypes: MealKey[] = ['breakfast', 'lunch', 'dinner', 'snacks', 'snacks_night'];
    const slot = mealTypes.includes(suggestion.mealType as MealKey) ? suggestion.mealType as MealKey : 'snacks';
    const food: Food = {
      id: `suggested_${Date.now()}`,
      name: suggestion.name,
      category: 'AI meal ideas',
      servingSize: suggestion.portion,
      servingWeightGrams: 100,
      calories: suggestion.calories,
      protein: suggestion.protein,
      carbs: suggestion.carbs,
      fat: suggestion.fat,
      source: 'suggested',
    };
    const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setDay((current) => ({ ...current, meals: { ...current.meals, [slot]: [...current.meals[slot], { logId, food, servings: 1 }] } }));
    setMealCollapseTick((n) => n + 1);
    if (!user) return;
    const saved = api.addMeal(selectedDate, {
      mealType: slot,
      foodName: `${suggestion.name} [suggested:${suggestion.portion}]`,
      calories: suggestion.calories,
      protein: suggestion.protein,
      carbs: suggestion.carbs,
      fat: suggestion.fat,
      quantity: 1,
    }).then(({ log }) => log.meals[log.meals.length - 1].id);
    pendingIds.current.set(logId, saved);
    saved.then((realId) => {
      pendingIds.current.delete(logId);
      setServerDay((current) => current.date !== selectedDate ? current : { ...current, meals: { ...current.meals, [slot]: current.meals[slot].map((item) => item.logId === logId ? { ...item, logId: realId } : item) } });
    }).catch(syncFailed);
  };

  const deleteCustomFood = async (id: string) => {
    if (user) {
      await api.deleteCustomFood(id);
      setAccountCustomFoods((items) => items.filter((food) => food.id !== id));
      return;
    }
    setGuestCustomFoods((items) => items.filter((food) => food.id !== id));
  };

  const resetAllLogs = async () => {
    await api.resetAllLogs();
    setServerDay(freshDay(selectedDate));
    setStreak(0);
    setReloadTick((tick) => tick + 1);
  };

  const deleteAccount = async (currentPassword: string) => {
    await api.deleteAccount(currentPassword);
    setProfileOpen(false);
    setChangePasswordOpen(false);
    logout();
  };

  const clearGuestData = async () => {
    setGuestProfile(DEFAULT_PROFILE);
    setGuestDay(freshDay());
    setDemoShowcase(null);
    setGuestCustomFoods([]);
    setGuestAvatarUrl(null);
    setGuestCoverUrl(null);
    setSelectedDate(todayKey());
    sessionStorage.removeItem('guest_login_prompt_shown');
  };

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
      setDay(() => freshDay(selectedDate));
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
        ? 'bg-[#059669] text-white shadow-sm'
        : 'bg-white text-[#4A5D57] hover:bg-white/80 hover:text-[#0F1F1C] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]'
    }`;

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className="min-h-screen bg-[#EEF3F1] font-sans text-[#0F1F1C] transition-colors duration-300 dark:bg-[#0B1114] dark:text-slate-100">
        <Header
          isDark={isDark}
          onToggleTheme={() => setIsDark((v) => !v)}
          user={user}
          onLoginClick={openAuth}
          onLogout={logout}
          streak={demoActive ? demoShowcase?.days.length ?? 0 : streak}
          demoMode={demoActive}
        />

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="print-hidden mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#CFDCD6] bg-[#E2EBE7] p-1 dark:border-[#223139] dark:bg-[#131C21]">
                <button className={tabCls('tracker')} onClick={() => setTab('tracker')}>
                  <Utensils className="h-4 w-4" /> Tracker
                </button>
                <button className={tabCls('progress')} onClick={() => setTab('progress')}>
                  <BarChart3 className="h-4 w-4" /> Progress
                </button>
              <button
                onClick={() => setProfileOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#4A5D57] transition hover:bg-white/80 hover:text-[#0F1F1C] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]"
              >
                <User className="h-4 w-4 text-[#059669] dark:text-emerald-400" /> Profile
              </button>
              <button
                onClick={() => setGuideOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#4A5D57] transition hover:bg-white/80 hover:text-[#0F1F1C] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]"
              >
                <HelpCircle className="h-4 w-4 text-[#059669] dark:text-emerald-400" /> Guide
              </button>
              <button
                onClick={() => setAboutOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#4A5D57] transition hover:bg-white/80 hover:text-[#0F1F1C] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]"
              >
                <Info className="h-4 w-4 text-[#059669] dark:text-emerald-400" /> About
              </button>
            </div>

            {tab === 'tracker' && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#CFDCD6] bg-[#E2EBE7] p-1 dark:border-[#223139] dark:bg-[#131C21]">
                <button
                  onClick={() => setRecipesOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-[#DCE7E2] bg-white px-3 py-2 text-xs font-semibold text-[#4A5D57] transition hover:bg-white/80 hover:text-[#0F1F1C] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]"
                >
                  <BookOpen className="h-4 w-4 text-[#059669] dark:text-emerald-400" /> My Recipes
                </button>
                <button
                  onClick={copyYesterday}
                  disabled={!user || copying || dayLoading}
                  title="Copy all meals from the previous day to the selected date"
                  className="flex items-center gap-1.5 rounded-xl border border-[#DCE7E2] bg-white px-3 py-2 text-xs font-semibold text-[#4A5D57] transition hover:bg-white/80 hover:text-[#0F1F1C] disabled:opacity-50 dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]"
                >
                  {copying ? <Loader2 className="h-4 w-4 animate-spin text-[#059669] dark:text-emerald-400" /> : <Copy className="h-4 w-4 text-[#059669] dark:text-emerald-400" />} Copy Yesterday
                </button>
                <button onClick={clearDay} className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#4A5D57] transition hover:bg-rose-50 hover:text-rose-600 dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-400">
                  <RotateCcw className="h-4 w-4" /> Clear Day
                </button>
                {dayLoading && <Loader2 className="h-4 w-4 animate-spin text-[#059669] dark:text-emerald-400" />}
                <label className="flex items-center gap-2 rounded-xl border border-[#DCE7E2] bg-white px-3 py-1.5 text-sm font-semibold text-[#0F1F1C] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100">
                  <CalendarDays className="h-4 w-4 text-[#059669] dark:text-emerald-400" />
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
                    className="rounded-xl border border-[#DCE7E2] bg-white px-3 py-2 text-xs font-semibold text-[#4A5D57] transition hover:bg-white/80 hover:text-[#0F1F1C] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]"
                  >
                    Today
                  </button>
                )}
              </div>
            )}
          </div>

          {tab === 'tracker' && !user && demoActive && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/10">
              <p className="text-sm font-bold text-[#065F46] dark:text-emerald-300">Viewing Demo Data <span className="ml-1 text-xs font-medium text-[#065F46]/80 dark:text-emerald-300/80">· Sample logs are saved on this device</span></p>
              <button onClick={clearDemo} className="rounded-lg border border-[#A7F3D0] bg-white px-3 py-1.5 text-xs font-bold text-[#065F46] transition hover:bg-[#D1FAE5] dark:border-emerald-500/30 dark:bg-transparent dark:text-emerald-300 dark:hover:bg-emerald-500/10">Clear Demo Data</button>
            </div>
          )}
          {tab === 'tracker' && !user && !demoActive && mealCount === 0 && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#A7F3D0] bg-gradient-to-r from-[#ECFDF5] to-[#F4F9F7] p-4 shadow-[0_2px_10px_rgba(15,31,28,0.04)] dark:border-emerald-500/20 dark:from-[#101F1D] dark:to-[#131C21] sm:px-5">
              <div><p className="font-bold text-[#0F1F1C] dark:text-slate-100">Explore with Demo Data</p><p className="mt-0.5 text-xs text-[#4A5D57] dark:text-slate-400">Preview full charts &amp; meal logs without signing up</p></div>
              <button onClick={exploreDemo} className="rounded-xl bg-[#059669] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#047857]">Explore with Demo Data</button>
            </div>
          )}

          {syncError && (
            <div className="print-hidden mb-4 flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              <span>{syncError}</span>
              <button onClick={() => setSyncError('')} className="text-xs underline">
                Dismiss
              </button>
            </div>
          )}

          {tab === 'progress' ? (
            <ProgressView
              loggedIn={!!user || demoActive}
              isDark={isDark}
              targetCalories={metrics.targetCalories}
              macroTargets={metrics.macros}
              report={{
                name: user?.name ?? '',
                age: profile.age,
                gender: profile.gender,
                heightCm: getHeightCm(profile),
                weightKg: getWeightKg(profile),
                bmi: metrics.bmi,
                bmr: metrics.bmr,
                tdee: metrics.tdee,
                goal: GOALS.find((goal) => goal.value === profile.goal)?.label ?? profile.goal,
                targetCalories: metrics.targetCalories,
                macroTargets: metrics.macros,
              }}
              onLoginClick={openAuth}
              demoData={demoActive ? demoCharts : null}
              refreshKey={reloadTick}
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
                  <h2 className="flex items-center gap-2 border-b border-[#D5E0DB] pb-2 text-lg font-bold dark:border-[#223139]">
                    <Utensils className="h-5 w-5 text-[#059669] dark:text-emerald-400" /> Meal Log
                    {user && <span className="text-sm font-medium text-[#4A5D57] dark:text-slate-400">({selectedDate})</span>}
                  </h2>
                  <AiQuickLogInline
                    loggedIn={!!user}
                    date={selectedDate}
                    onLoginClick={openAuth}
                    onLogged={() => setReloadTick((n) => n + 1)}
                    remaining={{
                      calories: Math.max(0, Math.round(metrics.targetCalories - totals.calories)),
                      protein: Math.max(0, Math.round(metrics.macros.protein - totals.protein)),
                      carbs: Math.max(0, Math.round(metrics.macros.carbs - totals.carbs)),
                      fat: Math.max(0, Math.round(metrics.macros.fat - totals.fat)),
                    }}
                    onLogSuggestion={logSuggestedMeal}
                  />
                  <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-3">
                  {MEAL_SLOTS.slice(0, 3).map((s) => (
                    <MealSection
                      key={s.key}
                      label={s.label}
                      icon={s.icon}
                      badgeClass={s.badgeClass}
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
                    <MealSection key={s.key} label={s.label} icon={s.icon} badgeClass={s.badgeClass} items={day.meals[s.key]} onAdd={() => { setStagedFoods([]); setModalMeal(s.key); }} collapseTick={mealCollapseTick} onSetServings={(id, v) => setServings(s.key, id, v)} onRemove={(id) => removeFood(s.key, id)} />
                  ))}
                  </div>
              </section>
            </div>
          )}
        </main>

        <FoodSearchModal open={modalMeal !== null} mealType={modalMeal} mealLabel={modalLabel} onClose={closeModal} onSelect={stageFood} staged={stagedFoods} onStage={stageFood} onSetQuantity={(id, quantity) => setStagedFoods((items) => quantity <= 0 ? items.filter((item) => item.food.id !== id) : items.map((item) => item.food.id === id ? { ...item, quantity } : item))} onCommit={addFood} totalCalories={stagedFoods.reduce((sum, item) => sum + item.food.calories * item.quantity, 0)} customFoods={customFoods} onCreateCustomFood={createCustomFood} onDeleteCustomFood={deleteCustomFood} />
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
          <ProfileModal profile={profile} name={user?.name ?? 'Guest'} email={user?.email} avatarUrl={user ? user.avatarUrl ?? null : guestAvatarUrl} coverUrl={user ? user.coverUrl ?? null : guestCoverUrl} onPhotoChange={updateProfilePhoto} onSave={updateProfile} onClose={() => setProfileOpen(false)} onChangePassword={() => setChangePasswordOpen(true)} onResetLogs={resetAllLogs} onDeleteAccount={deleteAccount} onClearLocalData={clearGuestData} />
        )}
        {changePasswordOpen && user && <ChangePasswordModal email={user.email} onClose={() => setChangePasswordOpen(false)} />}
        <RecipesModal
          open={recipesOpen}
          date={selectedDate}
          onClose={() => setRecipesOpen(false)}
          onLogged={() => setReloadTick((n) => n + 1)}
        />
        {guideOpen && <UserGuideModal onClose={closeGuide} />}
        {aboutOpen && <AboutModal onClose={() => setAboutOpen(false)} />}
        <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={handleAuthenticated} onExploreDemo={exploreDemo} />
      </div>
    </div>
  );
}
