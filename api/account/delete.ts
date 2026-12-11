import type { VercelRequest, VercelResponse } from '@vercel/node';
import bcrypt from 'bcryptjs';
import { prisma } from '../_lib/prisma.js';
import { HttpError, handleError, methodNotAllowed, requireUserId } from '../_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    const userId = requireUserId(req);
    const password = req.body?.currentPassword;
    if (typeof password !== 'string' || !password) throw new HttpError(400, 'Current password is required');
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, password: true } });
    if (!user) throw new HttpError(401, 'Account not found');
    if (!(await bcrypt.compare(password, user.password))) throw new HttpError(400, 'Current password is incorrect');
    await prisma.$transaction([
      prisma.emailOtp.deleteMany({ where: { email: user.email } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);
    return res.status(200).json({ success: true });
  } catch (error) {
    return handleError(res, error);
  }
}
