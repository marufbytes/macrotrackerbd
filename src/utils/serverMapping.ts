import type { Food, Goal, MealKey, MealLog, UserProfile } from '../types';
import type { ServerLog, ServerMealItem, ServerProfile } from '../services/api';
import { allFoods } from '../data/foods';
import { cmToFtIn, kgToLbs } from './conversions';
import { MEAL_KEYS, emptyMealLog, round1, todayKey } from './nutrition';
import { getHeightCm, getWeightKg } from './health';

const foodByName = new Map<string, Food>(allFoods.map((f) => [f.name, f]));

export const isValidProfile = (p: UserProfile): boolean =>
  getHeightCm(p) > 0 && getWeightKg(p) > 0 && p.age > 0;

export const toServerProfile = (p: UserProfile, targetCalories: number): ServerProfile => ({
  heightCm: round1(getHeightCm(p)),
  weightKg: round1(getWeightKg(p)),
  age: Math.round(p.age),
  gender: p.gender,
  activityLevel: String(p.activityLevel),
  goal: p.goal,
  targetCalories: Math.round(targetCalories),
  customCalories: p.customCalories ?? null,
  customProtein: p.customProtein ?? null,
  customCarbs: p.customCarbs ?? null,
  customFat: p.customFat ?? null,
  customWaterMl: p.customWaterMl ?? null,
  date: todayKey(),
});

/** Merge a saved server profile onto a base profile (keeps the base's preferred units). */
export const fromServerProfile = (sp: ServerProfile, base: UserProfile): UserProfile => {
  const { ft, inches } = cmToFtIn(sp.heightCm);
  const goals: Goal[] = ['lose', 'maintain', 'bulk'];
  return {
    ...base,
    age: sp.age,
    gender: sp.gender === 'female' ? 'female' : 'male',
    activityLevel: Number(sp.activityLevel) || base.activityLevel,
    goal: goals.includes(sp.goal as Goal) ? (sp.goal as Goal) : base.goal,
    heightCm: round1(sp.heightCm),
    heightFt: ft,
    heightIn: inches,
    weightValue: base.weightUnit === 'kg' ? round1(sp.weightKg) : round1(kgToLbs(sp.weightKg)),
    customCalories: sp.customCalories ?? null,
    customProtein: sp.customProtein ?? null,
    customCarbs: sp.customCarbs ?? null,
    customFat: sp.customFat ?? null,
    customWaterMl: sp.customWaterMl ?? null,
  };
};

const toFood = (m: ServerMealItem): Food => {
  const suggestion = m.foodName.match(/ \[suggested:([^\]]{1,100})\]$/);
  const portion = m.foodName.match(/ \[portion:(\d+)(ml|g)\]$/);
  const name = m.foodName.replace(/ \[suggested:[^\]]{1,100}\]$/, '').replace(/ \[portion:\d+(?:ml|g)\]$/, '');
  const catalog = foodByName.get(name);
  const amount = portion ? Number(portion[1]) : catalog?.servingWeightGrams ?? 100;
  const unit = portion?.[2] === 'ml' || catalog?.servingSize.toLowerCase().includes('ml') ? 'ml' : 'g';
  return {
    id: catalog?.id ?? `db_${m.id}`,
    name,
    category: suggestion ? 'AI meal ideas' : catalog?.category ?? 'Logged',
    servingSize: suggestion?.[1] ?? (portion ? `1 portion (${amount}${unit})` : catalog?.servingSize ?? '1 serving'),
    servingWeightGrams: amount,
    unit,
    calories: m.calories,
    protein: m.protein,
    carbs: m.carbs,
    fat: m.fat,
    source: suggestion ? 'suggested' : catalog?.source ?? 'local',
  };
};

export const fromServerLog = (log: ServerLog): { date: string; meals: MealLog; waterMl: number } => {
  const meals = emptyMealLog();
  for (const m of log.meals) {
    const key = (MEAL_KEYS as string[]).includes(m.mealType) ? (m.mealType as MealKey) : 'snacks';
    meals[key].push({ logId: m.id, food: toFood(m), servings: m.quantity });
  }
  return { date: log.date, meals, waterMl: log.waterMl };
};
