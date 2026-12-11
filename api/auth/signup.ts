import type { VercelRequest, VercelResponse } from '@vercel/node';
import bcrypt from 'bcryptjs';
import { prisma } from '../_lib/prisma.js';
import { HttpError, handleError, methodNotAllowed, signToken } from '../_lib/auth.js';
import { consumeOtp } from '../_lib/mailer.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    const { name, email, password, confirmPassword, otp } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) throw new HttpError(400, 'Name is required');
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, 'Valid email is required');
    if (typeof password !== 'string' || password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    if (password !== confirmPassword) throw new HttpError(400, 'Passwords do not match');

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) throw new HttpError(409, 'Email already registered');

    await consumeOtp(normalizedEmail, 'signup', otp);

    const user = await prisma.user.create({
      data: { name: name.trim(), email: normalizedEmail, password: await bcrypt.hash(password, 10) },
      select: { id: true, name: true, email: true, avatarUrl: true, coverUrl: true },
    });
    return res.status(201).json({ token: signToken(user.id), user });
  } catch (err) {
    return handleError(res, err);
  }
}
