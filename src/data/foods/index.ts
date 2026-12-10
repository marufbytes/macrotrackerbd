import type { Food } from '../../types';
import { riceAndGrains } from './riceAndGrains';
import { breadsAndRotis } from './breadsAndRotis';
import { daalAndCurries } from './daalAndCurries';
import { fishItems } from './fishItems';
import { meatAndPoultry } from './meatAndPoultry';
import { bhortaAndVaji } from './bhortaAndVaji';
import { streetAndFastFood } from './streetAndFastFood';
import { sweetsPithasAndBakery } from './sweetsPithasAndBakery';
import { packagedAndBranded } from './packagedAndBranded';
import { drinksAndFruits } from './drinksAndFruits';
import { everydayBangladeshiFoods } from './everydayBangladeshi';

export const allFoods: Food[] = [
  ...riceAndGrains,
  ...breadsAndRotis,
  ...daalAndCurries,
  ...fishItems,
  ...meatAndPoultry,
  ...bhortaAndVaji,
  ...streetAndFastFood,
  ...sweetsPithasAndBakery,
  ...packagedAndBranded,
  ...drinksAndFruits,
  ...everydayBangladeshiFoods,
];

export const foodCategories: string[] = Array.from(new Set(allFoods.map((f) => f.category)));

