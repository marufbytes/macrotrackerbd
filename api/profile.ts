import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';
import { HttpError, handleError, isDate, methodNotAllowed, num, requireUserId, todayString } from './_lib/auth.js';
import { ensureDailyWeight } from './_lib/weight.js';
import customFoods from './_lib/routes/custom-foods.js';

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

const MAX_IMAGE_LENGTH = 500 * 1024;
function imageValue(value: unknown, field: string): string | null {
  if (value === null) return null;
  if (typeof value !== 'string' || !value.startsWith('data:image/jpeg;base64,')) {
    throw new HttpError(400, `${field} must be a compressed JPEG image`);
  }
  if (value.length > MAX_IMAGE_LENGTH) throw new HttpError(413, `${field} must be smaller than 500 KB`);
  return value;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const resource = Array.isArray(req.query.resource) ? req.query.resource[0] : req.query.resource;
  if (resource === 'custom-food') return customFoods(req, res);
  if (req.method !== 'GET' && req.method !== 'PUT') return methodNotAllowed(res, ['GET', 'PUT']);
  try {
    const userId = requireUserId(req);

    if (req.method === 'GET') {
      const todayParam = Array.isArray(req.query.today) ? req.query.today[0] : req.query.today;
      const today = isDate(todayParam) ? todayParam : todayString();
      const [profile, user] = await Promise.all([
        prisma.profile.findUnique({ where: { userId } }),
        prisma.user.findUnique({ where: { id: userId }, select: { avatarUrl: true, coverUrl: true } }),
      ]);
      if (profile && profile.weightKg > 0) {
        await ensureDailyWeight(userId, today, profile.weightKg).catch(() => undefined);
      }
      return res.status(200).json({ profile, user });
    }

    const b = req.body ?? {};
    const hasAvatar = Object.prototype.hasOwnProperty.call(b, 'avatarUrl');
    const hasCover = Object.prototype.hasOwnProperty.call(b, 'coverUrl');
    if ((hasAvatar || hasCover) && b.heightCm === undefined) {
      const data: { avatarUrl?: string | null; coverUrl?: string | null } = {};
      if (hasAvatar) data.avatarUrl = imageValue(b.avatarUrl, 'avatarUrl');
      if (hasCover) data.coverUrl = imageValue(b.coverUrl, 'coverUrl');
      const user = await prisma.user.update({ where: { id: userId }, data, select: { avatarUrl: true, coverUrl: true } });
      return res.status(200).json({ user });
    }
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
