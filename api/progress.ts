import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';
import { handleError, methodNotAllowed, requireUserId } from './_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const userId = requireUserId(req);
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - 29);
    const sinceStr = since.toISOString().slice(0, 10);

    const [logs, weights] = await Promise.all([
      prisma.dailyLog.findMany({
        where: { userId, date: { gte: sinceStr } },
        include: { meals: true },
        orderBy: { date: 'asc' },
      }),
      prisma.weightLog.findMany({
        where: { userId, date: { gte: sinceStr } },
        orderBy: { date: 'asc' },
        select: { date: true, weightKg: true },
      }),
    ]);

    const round = (n: number) => Math.round(n * 10) / 10;
    const daily = logs.map((log) => {
      const t = log.meals.reduce(
        (a, m) => ({
          calories: a.calories + m.calories * m.quantity,
          protein: a.protein + m.protein * m.quantity,
          carbs: a.carbs + m.carbs * m.quantity,
          fat: a.fat + m.fat * m.quantity,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 },
      );
      return {
        date: log.date,
        calories: Math.round(t.calories),
        protein: round(t.protein),
        carbs: round(t.carbs),
        fat: round(t.fat),
        waterMl: log.waterMl,
      };
    });

    return res.status(200).json({ daily, weights });
  } catch (err) {
    return handleError(res, err);
  }
}
