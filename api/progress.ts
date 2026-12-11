import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';
import { handleError, isDate, methodNotAllowed, requireUserId, todayString } from './_lib/auth.js';
import { ensureDailyWeight } from './_lib/weight.js';

const addDays = (date: string, delta: number): string => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
};

/** Consecutive logged days ending today (or yesterday, so the streak survives until the day ends). */
async function computeStreak(userId: string, today: string): Promise<number> {
  const rows = await prisma.dailyLog.findMany({
    where: { userId, date: { lte: today }, meals: { some: {} } },
    select: { date: true },
    orderBy: { date: 'desc' },
    take: 1000,
  });
  const dates = new Set(rows.map((r) => r.date));
  let cursor = dates.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (dates.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const userId = requireUserId(req);
    const q = (v: unknown) => (Array.isArray(v) ? v[0] : v);
    const todayParam = q(req.query.today);
    const today = isDate(todayParam) ? todayParam : todayString();

    // Lightweight mode used by the header badge
    if (q(req.query.streakOnly)) {
      return res.status(200).json({ streak: await computeStreak(userId, today) });
    }
    const sinceStr = addDays(today, -29);
    await ensureDailyWeight(userId, today).catch(() => undefined);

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

    return res.status(200).json({ daily, weights, streak: await computeStreak(userId, today) });
  } catch (err) {
    return handleError(res, err);
  }
}
