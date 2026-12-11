import type { VercelRequest, VercelResponse } from '@vercel/node';
import bcrypt from 'bcryptjs';
import { prisma } from '../_lib/prisma.js';
import { HttpError, handleError, methodNotAllowed } from '../_lib/auth.js';
import { cleanEmail, consumeOtp, isEmail } from '../_lib/mailer.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    const { email, otp, newPassword, confirmPassword } = req.body ?? {};
    if (!isEmail(email)) throw new HttpError(400, 'Valid email is required');
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      throw new HttpError(400, 'Password must be at least 6 characters');
    }
    if (newPassword !== confirmPassword) throw new HttpError(400, 'Passwords do not match');

    const normalized = cleanEmail(email);
    await consumeOtp(normalized, 'reset', otp);

    const updated = await prisma.user.updateMany({
      where: { email: normalized },
      data: { password: await bcrypt.hash(newPassword, 10) },
    });
    if (updated.count === 0) throw new HttpError(400, 'Invalid or expired code');
    return res.status(200).json({ success: true });
  } catch (err) {
    return handleError(res, err);
  }
}
