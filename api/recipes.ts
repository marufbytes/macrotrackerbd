import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';
import { HttpError, handleError, methodNotAllowed, num, requireUserId } from './_lib/auth.js';

const first = (value: unknown) => Array.isArray(value) ? value[0] : value;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['GET', 'POST', 'DELETE'].includes(req.method ?? '')) return methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
  try {
    const userId = requireUserId(req);
    if (req.method === 'GET') {
      const recipes = await prisma.recipe.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
      return res.status(200).json({ recipes });
    }

    if (req.method === 'POST') {
      const body = req.body ?? {};
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const servings = num(body.servings, 'servings');
      if (!name || name.length > 100) throw new HttpError(400, 'Recipe name is required (up to 100 characters)');
      if (servings <= 0 || !Array.isArray(body.ingredients) || body.ingredients.length === 0 || body.ingredients.length > 100) {
        throw new HttpError(400, 'Add ingredients and a serving count above 0');
      }
      const ingredients = body.ingredients.map((item: Record<string, unknown>) => {
        const ingredientName = typeof item.name === 'string' ? item.name.trim() : '';
        const servingSize = typeof item.servingSize === 'string' ? item.servingSize.trim() : '';
        const quantity = num(item.quantity, 'ingredient quantity');
        const calories = num(item.calories, 'ingredient calories');
        const protein = num(item.protein, 'ingredient protein');
        const carbs = num(item.carbs, 'ingredient carbs');
        const fat = num(item.fat, 'ingredient fat');
        if (!ingredientName || !servingSize || quantity <= 0 || [calories, protein, carbs, fat].some((value) => value < 0)) {
          throw new HttpError(400, 'Recipe ingredient values are invalid');
        }
        return { name: ingredientName, servingSize, quantity, calories, protein, carbs, fat };
      });
      const total = (field: 'calories' | 'protein' | 'carbs' | 'fat') => ingredients.reduce((sum, item) => sum + item[field] * item.quantity, 0) / servings;
      const recipe = await prisma.recipe.create({
        data: {
          userId, name, servings, ingredientsJson: ingredients,
          caloriesPerServing: total('calories'), proteinPerServing: total('protein'),
          carbsPerServing: total('carbs'), fatPerServing: total('fat'),
        },
      });
      return res.status(201).json({ recipe });
    }

    const id = first(req.query.id);
    if (typeof id !== 'string' || !id) throw new HttpError(400, 'id query param is required');
    const deleted = await prisma.recipe.deleteMany({ where: { id, userId } });
    if (!deleted.count) throw new HttpError(404, 'Recipe not found');
    return res.status(200).json({ success: true });
  } catch (error) {
    return handleError(res, error);
  }
}
