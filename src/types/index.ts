export interface Food {
  id: string;
  /** English name + Bangla script / phonetic name */
  name: string;
  aliases?: string[];
  category: string;
  servingSize: string;
  servingWeightGrams: number;
  unit?: 'g' | 'ml';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Set for items fetched from Open Food Facts */
  source?: 'local' | 'openfoodfacts' | 'custom' | 'suggested';
}

export type MealKey = 'breakfast' | 'lunch' | 'dinner' | 'snacks' | 'snacks_night';

export interface MealItem {
  logId: string;
  food: Food;
  /** Number of servings (1 = one servingSize). Grams are derived from this. */
  servings: number;
}

export type MealLog = Record<MealKey, MealItem[]>;

export type Gender = 'male' | 'female';
export type HeightUnit = 'cm' | 'ftin';
export type WeightUnit = 'kg' | 'lbs';
export type Goal = 'lose' | 'maintain' | 'bulk';

export interface UserProfile {
  age: number;
  gender: Gender;
  activityLevel: number;
  goal: Goal;
  heightUnit: HeightUnit;
  weightUnit: WeightUnit;
  /** Raw values as entered, in the currently selected units */
  heightCm: number;
  heightFt: number;
  heightIn: number;
  weightValue: number;
  /** Custom daily targets; null/undefined means use the calculated value */
  customCalories?: number | null;
  customProtein?: number | null;
  customCarbs?: number | null;
  customFat?: number | null;
  customWaterMl?: number | null;
}

export interface MacroTargets {
  protein: number;
  carbs: number;
  fat: number;
}

export interface HealthMetrics {
  bmi: number;
  bmiCategory: 'Underweight' | 'Normal' | 'Overweight' | 'Obese';
  bmr: number;
  tdee: number;
  targetCalories: number;
  macros: MacroTargets;
  waterTargetMl: number;
}

export interface Totals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

