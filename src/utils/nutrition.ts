import type { Food, MealItem, MealLog, MealKey, Totals } from '../types';

export const MEAL_KEYS: MealKey[] = ['breakfast', 'lunch', 'dinner', 'snacks', 'snacks_night'];

export const emptyMealLog = (): MealLog => ({ breakfast: [], lunch: [], dinner: [], snacks: [], snacks_night: [] });

export const itemTotals = (item: MealItem): Totals => ({
  calories: Math.round((item.food.source === 'custom' || item.food.source === 'suggested' ? item.food.calories : item.food.protein * 4 + item.food.carbs * 4 + item.food.fat * 9) * item.servings),
  protein: item.food.protein * item.servings,
  carbs: item.food.carbs * item.servings,
  fat: item.food.fat * item.servings,
});

export const sumTotals = (items: MealItem[]): Totals =>
  items.reduce<Totals>(
    (acc, item) => {
      const t = itemTotals(item);
      return {
        calories: acc.calories + t.calories,
        protein: acc.protein + t.protein,
        carbs: acc.carbs + t.carbs,
        fat: acc.fat + t.fat,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

export const dayTotals = (meals: MealLog): Totals =>
  sumTotals(MEAL_KEYS.flatMap((k) => meals[k]));

export const itemGrams = (item: MealItem): number =>
  Math.round(item.food.servingWeightGrams * item.servings);

export const gramsToServings = (food: Food, grams: number): number =>
  food.servingWeightGrams > 0 ? grams / food.servingWeightGrams : 1;

export const round1 = (n: number): number => Math.round(n * 10) / 10;

export const todayKey = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

