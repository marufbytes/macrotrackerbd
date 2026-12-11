import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';
import { HttpError, handleError, isDate, methodNotAllowed, num, requireUserId } from './_lib/auth.js';
import { ensureDailyWeight } from './_lib/weight.js';

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['GET', 'POST', 'PUT', 'DELETE'].includes(req.method ?? '')) {
    return methodNotAllowed(res, ['GET', 'POST', 'PUT', 'DELETE']);
  }
  try {
    const userId = requireUserId(req);

    if (req.method === 'GET') {
      const date = first(req.query.date);
      if (!isDate(date)) throw new HttpError(400, 'date query param (YYYY-MM-DD) is required');
      const log = await prisma.dailyLog.findUnique({
        where: { userId_date: { userId, date } },
        include: { meals: { orderBy: { createdAt: 'asc' } } },
      });
      return res.status(200).json({ log: log ?? { id: null, date, waterMl: 0, meals: [] } });
    }

    if (req.method === 'POST') {
      const b = req.body ?? {};
      if (!isDate(b.date)) throw new HttpError(400, 'date (YYYY-MM-DD) is required');
      const date: string = b.date;

      const mealInputs: unknown[] = Array.isArray(b.meals) ? b.meals : b.meal !== undefined && b.meal !== null ? [b.meal] : [];
      const hasMeal = mealInputs.length > 0;
      const hasWater = b.waterMl !== undefined && b.waterMl !== null;
      if (!hasMeal && !hasWater) throw new HttpError(400, 'Provide a meal or waterMl');

      const mealData: {
        mealType: string; foodName: string; calories: number; protein: number; carbs: number; fat: number; quantity: number;
      }[] = [];
      for (const m of mealInputs) {
        if (!m || typeof m !== 'object') throw new HttpError(400, 'meal must be an object');
        const meal = m as Record<string, unknown>;
        if (typeof meal.mealType !== 'string' || !meal.mealType) throw new HttpError(400, 'meal.mealType is required');
        if (typeof meal.foodName !== 'string' || !meal.foodName) throw new HttpError(400, 'meal.foodName is required');
        mealData.push({
          mealType: meal.mealType,
          foodName: meal.foodName,
          calories: num(meal.calories, 'meal.calories'),
          protein: num(meal.protein ?? 0, 'meal.protein'),
          carbs: num(meal.carbs ?? 0, 'meal.carbs'),
          fat: num(meal.fat ?? 0, 'meal.fat'),
          quantity: meal.quantity === undefined ? 1 : num(meal.quantity, 'meal.quantity'),
        });
      }
      const waterMl = hasWater ? Math.round(num(b.waterMl, 'waterMl')) : undefined;
      if (waterMl !== undefined && waterMl < 0) throw new HttpError(400, 'waterMl must be >= 0');

      const log = await prisma.dailyLog.upsert({
        where: { userId_date: { userId, date } },
        create: { userId, date, waterMl: waterMl ?? 0 },
        update: waterMl !== undefined ? { waterMl } : {},
      });
      const createdMeals = mealData.length ? await prisma.$transaction(mealData.map((meal) => prisma.mealItem.create({ data: { dailyLogId: log.id, ...meal } }))) : [];
      await ensureDailyWeight(userId, date).catch(() => undefined);

      const full = await prisma.dailyLog.findUnique({
        where: { id: log.id },
        include: { meals: { orderBy: { createdAt: 'asc' } } },
      });
      return res.status(hasMeal ? 201 : 200).json({ log: full, addedIds: createdMeals.map((meal) => meal.id) });
    }

    const id = first(req.query.id);
    if (typeof id !== 'string' || !id) throw new HttpError(400, 'id query param is required');

    // PUT ?id=<mealItemId> with { quantity } updates the servings of a meal item
    if (req.method === 'PUT') {
      const quantity = num(req.body?.quantity, 'quantity');
      if (quantity <= 0) throw new HttpError(400, 'quantity must be positive');
      const updated = await prisma.mealItem.updateMany({ where: { id, dailyLog: { userId } }, data: { quantity } });
      if (updated.count === 0) throw new HttpError(404, 'Meal item not found');
      return res.status(200).json({ success: true });
    }

    // DELETE ?id=<mealItemId>
    const result = await prisma.mealItem.deleteMany({ where: { id, dailyLog: { userId } } });
    if (result.count === 0) throw new HttpError(404, 'Meal item not found');
    return res.status(200).json({ success: true });
  } catch (err) {
    return handleError(res, err);
  }
}
