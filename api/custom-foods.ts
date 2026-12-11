import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';
import { HttpError, handleError, methodNotAllowed, num, requireUserId } from './_lib/auth.js';

const first = (value: unknown) => Array.isArray(value) ? value[0] : value;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['GET', 'POST', 'DELETE'].includes(req.method ?? '')) return methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
  try {
    const userId = requireUserId(req);

    if (req.method === 'GET') {
      const foods = await prisma.customFood.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
      return res.status(200).json({ foods });
    }

    if (req.method === 'POST') {
      const body = req.body ?? {};
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const servingLabel = typeof body.servingLabel === 'string' ? body.servingLabel.trim() : '';
      if (!name || name.length > 100) throw new HttpError(400, 'Food name is required (up to 100 characters)');
      if (!servingLabel || servingLabel.length > 60) throw new HttpError(400, 'Serving label is required (up to 60 characters)');
      const servingGrams = num(body.servingGrams, 'Serving weight');
      const calories = num(body.calories, 'Calories');
      const protein = num(body.protein, 'Protein');
      const carbs = num(body.carbs, 'Carbs');
      const fat = num(body.fat, 'Fat');
      if (servingGrams <= 0 || servingGrams > 100000 || [calories, protein, carbs, fat].some((value) => value < 0 || value > 100000)) {
        throw new HttpError(400, 'Serving size and nutrition values are out of range');
      }
      const food = await prisma.customFood.create({ data: { userId, name, servingLabel, servingGrams, calories, protein, carbs, fat } });
      return res.status(201).json({ food });
    }

    const id = first(req.query.id);
    if (typeof id !== 'string' || !id) throw new HttpError(400, 'id query param is required');
    const deleted = await prisma.customFood.deleteMany({ where: { id, userId } });
    if (!deleted.count) throw new HttpError(404, 'Custom food not found');
    return res.status(200).json({ success: true });
  } catch (error) {
    return handleError(res, error);
  }
}
