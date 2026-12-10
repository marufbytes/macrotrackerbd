import type { Food } from '../../types';

/**
 * Compact factory so large food tables stay readable.
 * Arguments: id, name, category, servingSize, servingWeightGrams, calories, protein, carbs, fat
 */
export const food = (
  id: string,
  name: string,
  category: string,
  servingSize: string,
  servingWeightGrams: number,
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
): Food => ({
  id,
  name,
  category,
  servingSize,
  servingWeightGrams,
  calories,
  protein,
  carbs,
  fat,
  ...(servingSize.toLowerCase().includes('ml') ? { unit: 'ml' as const } : { unit: 'g' as const }),
  source: 'local',
});

