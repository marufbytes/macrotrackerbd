import type { Goal, HealthMetrics, MacroTargets, UserProfile, Gender } from '../types';
import { ftInToCm, lbsToKg } from './conversions';

export const ACTIVITY_LEVELS = [
  { value: 1.2, label: 'Sedentary', desc: 'Desk job, little or no exercise' },
  { value: 1.375, label: 'Lightly Active', desc: 'Light exercise 1-3 days/week' },
  { value: 1.55, label: 'Moderately Active', desc: 'Moderate exercise 3-5 days/week' },
  { value: 1.725, label: 'Very Active', desc: 'Hard exercise 6-7 days/week' },
  { value: 1.9, label: 'Extra Active', desc: 'Physical job plus hard training' },
];

export const GOALS: { value: Goal; label: string; offset: number; proteinPerKg: number }[] = [
  { value: 'lose', label: 'Lose Fat', offset: -500, proteinPerKg: 2.0 },
  { value: 'maintain', label: 'Maintain', offset: 0, proteinPerKg: 1.6 },
  { value: 'bulk', label: 'Lean Bulk', offset: 300, proteinPerKg: 1.8 },
];

export const getHeightCm = (p: UserProfile): number =>
  p.heightUnit === 'cm' ? p.heightCm : ftInToCm(p.heightFt, p.heightIn);

export const getWeightKg = (p: UserProfile): number =>
  p.weightUnit === 'kg' ? p.weightValue : lbsToKg(p.weightValue);

export const calcBMI = (weightKg: number, heightCm: number): number => {
  const m = heightCm / 100;
  return m > 0 ? weightKg / (m * m) : 0;
};

export const bmiCategory = (bmi: number): HealthMetrics['bmiCategory'] => {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
};

/** Mifflin-St Jeor */
export const calcBMR = (gender: Gender, weightKg: number, heightCm: number, age: number): number => {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(gender === 'male' ? base + 5 : base - 161);
};

export const calcTDEE = (bmr: number, activity: number): number => Math.round(bmr * activity);

export const calcTargetCalories = (tdee: number, goal: Goal, gender: Gender): number => {
  const offset = GOALS.find((g) => g.value === goal)?.offset ?? 0;
  const floor = gender === 'male' ? 1500 : 1200;
  return Math.max(floor, tdee + offset);
};

/** Protein by body weight, fat 25% of calories, carbs fill the remainder. */
export const calcMacros = (targetCalories: number, weightKg: number, goal: Goal): MacroTargets => {
  const perKg = GOALS.find((g) => g.value === goal)?.proteinPerKg ?? 1.6;
  const protein = Math.round(Math.min(weightKg * perKg, (targetCalories * 0.4) / 4));
  const fat = Math.round((targetCalories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((targetCalories - protein * 4 - fat * 9) / 4));
  return { protein, carbs, fat };
};

/** ~35 ml per kg of body weight, rounded to nearest 50 ml, never below 1.5 L */
export const calcWaterTargetMl = (weightKg: number): number =>
  Math.max(1500, Math.round((weightKg * 35) / 50) * 50);

export const calcMetrics = (p: UserProfile): HealthMetrics => {
  const weightKg = getWeightKg(p) || 1;
  const heightCm = getHeightCm(p) || 1;
  const age = Number(p.age) || 0;
  const bmi = calcBMI(weightKg, heightCm);
  const bmr = calcBMR(p.gender, weightKg, heightCm, age);
  const tdee = calcTDEE(bmr, p.activityLevel);
  const targetCalories = p.customCalories || calcTargetCalories(tdee, p.goal, p.gender);
  const autoMacros = calcMacros(targetCalories, weightKg, p.goal);
  return {
    bmi,
    bmiCategory: bmiCategory(bmi),
    bmr,
    tdee,
    targetCalories,
    macros: {
      protein: p.customProtein ?? autoMacros.protein,
      carbs: p.customCarbs ?? autoMacros.carbs,
      fat: p.customFat ?? autoMacros.fat,
    },
    waterTargetMl: p.customWaterMl ?? calcWaterTargetMl(weightKg),
  };
};

