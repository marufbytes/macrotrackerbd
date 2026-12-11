import type { ProgressData } from '../services/api';

export interface ProgressReportRow {
  date: string;
  calories: number;
  target: number;
  protein: number;
  carbs: number;
  fat: number;
  waterLiters: number;
  weightKg: number | null;
}

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function create30DayRows(data: ProgressData, targetCalories: number, today = new Date()): ProgressReportRow[] {
  const daily = new Map(data.daily.map((entry) => [entry.date, entry]));
  const weights = new Map(data.weights.map((entry) => [entry.date, entry.weightKg]));
  return Array.from({ length: 30 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (29 - index));
    const key = dateKey(date);
    const entry = daily.get(key);
    return {
      date: key,
      calories: entry?.calories ?? 0,
      target: targetCalories,
      protein: entry?.protein ?? 0,
      carbs: entry?.carbs ?? 0,
      fat: entry?.fat ?? 0,
      waterLiters: Math.round((entry?.waterMl ?? 0) / 10) / 100,
      weightKg: weights.get(key) ?? null,
    };
  });
}

export function downloadProgressCsv(rows: ProgressReportRow[]) {
  const values = [
    ['Date', 'Calories (kcal)', 'Target (kcal)', 'Protein (g)', 'Carbs (g)', 'Fat (g)', 'Water (L)', 'Weight (kg)'],
    ...rows.map((row) => [row.date, row.calories, row.target, row.protein, row.carbs, row.fat, row.waterLiters.toFixed(2), row.weightKg ?? '']),
  ];
  const csv = `\uFEFF${values.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'macrotracker-bd-report.csv';
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
