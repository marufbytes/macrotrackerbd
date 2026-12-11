import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { HttpError, handleError, methodNotAllowed } from '../_lib/auth.js';
import { cleanEmail, isEmail, issueOtp } from '../_lib/mailer.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    const { email } = req.body ?? {};
    if (!isEmail(email)) throw new HttpError(400, 'Valid email is required');

    const normalized = cleanEmail(email);
    if (await prisma.user.findUnique({ where: { email: normalized } })) {
      throw new HttpError(409, 'Email already registered');
    }
    await issueOtp(normalized, 'signup');
    return res.status(200).json({ success: true });
  } catch (err) {
    return handleError(res, err);
  }
}
