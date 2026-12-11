import type { VercelRequest, VercelResponse } from '@vercel/node';
import bcrypt from 'bcryptjs';
import { prisma } from '../_lib/prisma.js';
import { HttpError, handleError, methodNotAllowed, requireUserId } from '../_lib/auth.js';
import { cleanEmail, consumeOtp, isEmail, issueOtp } from '../_lib/mailer.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    const userId = requireUserId(req);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new HttpError(401, 'User not found');
    const body = req.body ?? {};
    const email = typeof body.email === 'string' ? cleanEmail(body.email) : '';
    if (!isEmail(email) || email !== user.email) throw new HttpError(400, 'Email does not match your account');

    if (body.action === 'send-code') {
      await issueOtp(email, 'password-change');
      return res.status(200).json({ success: true });
    }

    const { currentPassword, newPassword, confirmPassword, otp } = body;
    if (typeof currentPassword !== 'string' || !currentPassword) throw new HttpError(400, 'Current password is required');
    if (!(await bcrypt.compare(currentPassword, user.password))) throw new HttpError(400, 'Current password is incorrect');
    if (typeof newPassword !== 'string' || newPassword.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    if (newPassword !== confirmPassword) throw new HttpError(400, 'Passwords do not match');
    await consumeOtp(email, 'password-change', otp);
    await prisma.user.update({ where: { id: user.id }, data: { password: await bcrypt.hash(newPassword, 10) } });
    return res.status(200).json({ success: true });
  } catch (err) {
    return handleError(res, err);
  }
}
