import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';
import { HttpError, handleError, isDate, methodNotAllowed, num, requireUserId, todayString } from './_lib/auth.js';

function str(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `${field} is required`);
  return value.trim();
}

/** Optional custom target: empty means "use the calculated value". */
function optionalTarget(value: unknown, field: string): number | null {
  if (value === undefined || value === null || value === '') return null;
  const n = Math.round(num(value, field));
  if (n < 0 || n > 20000) throw new HttpError(400, `${field} is out of range`);
  return n;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'PUT') return methodNotAllowed(res, ['GET', 'PUT']);
  try {
    const userId = requireUserId(req);

    if (req.method === 'GET') {
      const profile = await prisma.profile.findUnique({ where: { userId } });
      return res.status(200).json({ profile });
    }

    const b = req.body ?? {};
    const data = {
      heightCm: num(b.heightCm, 'heightCm'),
      weightKg: num(b.weightKg, 'weightKg'),
      age: Math.round(num(b.age, 'age')),
      gender: str(b.gender, 'gender'),
      activityLevel: str(b.activityLevel, 'activityLevel'),
      goal: str(b.goal, 'goal'),
      targetCalories: Math.round(num(b.targetCalories, 'targetCalories')),
      customCalories: optionalTarget(b.customCalories, 'customCalories'),
      customProtein: optionalTarget(b.customProtein, 'customProtein'),
      customCarbs: optionalTarget(b.customCarbs, 'customCarbs'),
      customFat: optionalTarget(b.customFat, 'customFat'),
      customWaterMl: optionalTarget(b.customWaterMl, 'customWaterMl'),
    };
    if (data.heightCm <= 0 || data.weightKg <= 0 || data.age <= 0 || data.targetCalories <= 0) {
      throw new HttpError(400, 'Numeric values must be positive');
    }

    // Client sends its local date so the weight log lands on the user's own "today".
    const date = isDate(b.date) ? b.date : todayString();
    const [profile] = await prisma.$transaction([
      prisma.profile.upsert({ where: { userId }, create: { userId, ...data }, update: data }),
      prisma.weightLog.upsert({
        where: { userId_date: { userId, date } },
        create: { userId, date, weightKg: data.weightKg },
        update: { weightKg: data.weightKg },
      }),
    ]);
    return res.status(200).json({ profile });
  } catch (err) {
    return handleError(res, err);
  }
}
