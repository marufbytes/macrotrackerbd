import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleError, HttpError } from './_lib/auth.js';
import login from './_lib/routes/auth/login.js';
import signup from './_lib/routes/auth/signup.js';
import sendOtp from './_lib/routes/auth/send-otp.js';
import forgotPassword from './_lib/routes/auth/forgot-password.js';
import resetPassword from './_lib/routes/auth/reset-password.js';
import changePassword from './_lib/routes/auth/change-password.js';

const actions = { login, signup, 'send-otp': sendOtp, 'forgot-password': forgotPassword, 'reset-password': resetPassword, 'change-password': changePassword };

export default function handler(req: VercelRequest, res: VercelResponse) {
  const action = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  const route = action && actions[action as keyof typeof actions];
  if (!route) return handleError(res, new HttpError(404, 'Unknown auth action'));
  return route(req, res);
}
