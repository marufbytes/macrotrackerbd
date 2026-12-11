import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { handleError, methodNotAllowed, requireUserId } from '../_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    const userId = requireUserId(req);
    await prisma.$transaction([
      prisma.dailyLog.deleteMany({ where: { userId } }),
      prisma.weightLog.deleteMany({ where: { userId } }),
    ]);
    return res.status(200).json({ success: true });
  } catch (error) {
    return handleError(res, error);
  }
}
