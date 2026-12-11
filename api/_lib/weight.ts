import { prisma } from './prisma.js';

/** Ensures a WeightLog exists for `date` using the user's saved profile weight without overwriting an explicit entry. */
export async function ensureDailyWeight(userId: string, date: string, knownWeightKg?: number): Promise<void> {
  const existing = await prisma.weightLog.findUnique({
    where: { userId_date: { userId, date } },
    select: { id: true },
  });
  if (existing) return;

  let weightKg = knownWeightKg;
  if (weightKg === undefined) {
    const profile = await prisma.profile.findUnique({
      where: { userId },
      select: { weightKg: true },
    });
    weightKg = profile?.weightKg;
  }
  if (!weightKg || weightKg <= 0) return;

  await prisma.weightLog.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, weightKg },
    update: {},
  });
}
