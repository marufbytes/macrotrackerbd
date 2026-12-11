import type { MealKey, MealLog, Food } from '../types';
import type { ProgressData } from '../services/api';
import { dayTotals, emptyMealLog } from './nutrition';

export interface DemoDay {
  date: string;
  meals: MealLog;
  waterMl: number;
}

export interface DemoShowcase {
  days: DemoDay[];
  weights: ProgressData['weights'];
}

const sampleFood = (id: string, name: string, calories: number, protein: number, carbs: number, fat: number): Food => ({
  id: `demo_${id}`,
  name,
  category: 'Bangladeshi meals',
  servingSize: '1 serving',
  servingWeightGrams: 100,
  calories,
  protein,
  carbs,
  fat,
  source: 'local',
});

const ruti = sampleFood('ruti', 'Ruti', 160, 4, 30, 3);
const egg = sampleFood('dim_bhaji', 'Dim Bhaji', 180, 10, 3, 14);
const rice = sampleFood('rice', 'Steamed Rice', 200, 4, 44, 0.5);
const fish = sampleFood('rui', 'Rui Mach Curry', 230, 22, 6, 13);
const dal = sampleFood('dal', 'Dal', 160, 9, 24, 3);
const biryani = sampleFood('biryani', 'Chicken Biryani', 580, 28, 72, 19);
const banana = sampleFood('banana', 'Banana', 105, 1, 27, 0.3);
const doi = sampleFood('doi', 'Doi', 140, 6, 18, 5);

const dateAtOffset = (daysAgo: number) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const mealItem = (food: Food, servings: number, day: number, slot: MealKey) => ({
  logId: `demo_${day}_${slot}_${food.id}`,
  food,
  servings,
});

export function createDemoShowcase(baseWeightKg: number): DemoShowcase {
  const days = Array.from({ length: 10 }, (_, index) => {
    const dayNumber = 9 - index;
    const variation = [0.9, 1, 1.1, 0.95, 1.05][index % 5];
    const meals = emptyMealLog();
    meals.breakfast = [mealItem(ruti, 1.5 * variation, index, 'breakfast'), mealItem(egg, 1, index, 'breakfast')];
    meals.lunch = [mealItem(rice, 1.5 * variation, index, 'lunch'), mealItem(fish, 1, index, 'lunch'), mealItem(dal, 1, index, 'lunch')];
    meals.dinner = [mealItem(biryani, variation, index, 'dinner')];
    meals.snacks = [mealItem(banana, 1, index, 'snacks'), mealItem(doi, 1, index, 'snacks')];
    return { date: dateAtOffset(dayNumber), meals, waterMl: 1750 + index * 75 };
  });
  const weights = [0, 1, 2, 3, 4].map((step) => ({
    date: days[Math.round(step * 9 / 4)].date,
    weightKg: Math.round((baseWeightKg + 1 - step * 0.25) * 10) / 10,
  }));
  return { days, weights };
}

export function demoProgressData(showcase: DemoShowcase): ProgressData {
  return {
    daily: showcase.days.map(({ date, meals, waterMl }) => ({ date, ...dayTotals(meals), waterMl })),
    weights: showcase.weights,
    streak: showcase.days.length,
  };
}
