import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleError, HttpError } from './_lib/auth.js';
import resetLogs from './_lib/routes/account/reset-logs.js';
import deleteAccount from './_lib/routes/account/delete.js';

const actions = { 'reset-logs': resetLogs, 'delete-account': deleteAccount };

export default function handler(req: VercelRequest, res: VercelResponse) {
  const action = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  const route = action && actions[action as keyof typeof actions];
  if (!route) return handleError(res, new HttpError(404, 'Unknown account action'));
  return route(req, res);
}
