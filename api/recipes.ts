import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { HttpError, handleError, methodNotAllowed, num, requireUserId } from './_lib/auth.js';

const MAX_RECIPES = 100;
const MAX_INGREDIENTS = 40;
const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);
const r1 = (n: number) => Math.round(n * 10) / 10;

interface Ingredient {
  name: string;
  servingSize: string;
  quantity: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** Ingredient macros are per one unit of `servingSize`; `quantity` is how many units go in the pot. */
function parseIngredients(raw: unknown): Ingredient[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new HttpError(400, 'Add at least one ingredient');
  if (raw.length > MAX_INGREDIENTS) throw new HttpError(400, `Too many ingredients (max ${MAX_INGREDIENTS})`);
  return raw.map((i, idx) => {
    const o = (i && typeof i === 'object' ? i : {}) as Record<string, unknown>;
    const name = typeof o.name === 'string' ? o.name.trim().slice(0, 120) : '';
    if (!name) throw new HttpError(400, `Ingredient ${idx + 1} needs a name`);
    const quantity = num(o.quantity, 'ingredient quantity');
    if (quantity <= 0 || quantity > 1000) throw new HttpError(400, 'ingredient quantity must be between 0 and 1000');
    const nonNeg = (v: unknown, f: string) => {
      const n = num(v ?? 0, f);
      if (n < 0 || n > 100000) throw new HttpError(400, `${f} is out of range`);
      return n;
    };
    return {
      name,
      servingSize: typeof o.servingSize === 'string' ? o.servingSize.slice(0, 60) : '',
      quantity,
      calories: nonNeg(o.calories, 'calories'),
      protein: nonNeg(o.protein, 'protein'),
      carbs: nonNeg(o.carbs, 'carbs'),
      fat: nonNeg(o.fat, 'fat'),
    };
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['GET', 'POST', 'DELETE'].includes(req.method ?? '')) return methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
  try {
    const userId = requireUserId(req);

    if (req.method === 'GET') {
      const recipes = await prisma.recipe.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
      return res.status(200).json({ recipes });
    }

    if (req.method === 'POST') {
      const b = req.body ?? {};
      const name = typeof b.name === 'string' ? b.name.trim().slice(0, 80) : '';
      if (!name) throw new HttpError(400, 'Recipe name is required');
      const servings = num(b.servings, 'servings');
      if (servings <= 0 || servings > 100) throw new HttpError(400, 'servings must be between 0 and 100');
      const ingredients = parseIngredients(b.ingredients);

      if ((await prisma.recipe.count({ where: { userId } })) >= MAX_RECIPES) {
        throw new HttpError(400, `Recipe limit reached (${MAX_RECIPES}). Delete some first.`);
      }

      const sum = (k: 'calories' | 'protein' | 'carbs' | 'fat') =>
        ingredients.reduce((s, i) => s + i[k] * i.quantity, 0);
      const recipe = await prisma.recipe.create({
        data: {
          userId,
          name,
          servings,
          ingredientsJson: ingredients as unknown as Prisma.InputJsonValue,
          caloriesPerServing: r1(sum('calories') / servings),
          proteinPerServing: r1(sum('protein') / servings),
          carbsPerServing: r1(sum('carbs') / servings),
          fatPerServing: r1(sum('fat') / servings),
        },
      });
      return res.status(201).json({ recipe });
    }

    const id = first(req.query.id);
    if (typeof id !== 'string' || !id) throw new HttpError(400, 'id query param is required');
    const result = await prisma.recipe.deleteMany({ where: { id, userId } });
    if (result.count === 0) throw new HttpError(404, 'Recipe not found');
    return res.status(200).json({ success: true });
  } catch (err) {
    return handleError(res, err);
  }
}
