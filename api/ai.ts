import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleError, HttpError } from './_lib/auth.js';
import parseMeal from './_lib/routes/ai/parse-meal.js';
import suggestMeal from './_lib/routes/ai/suggest-meal.js';
import weeklyCoach from './_lib/routes/ai/weekly-coach.js';

const actions = { 'parse-meal': parseMeal, 'suggest-meal': suggestMeal, 'weekly-coach': weeklyCoach };

export default function handler(req: VercelRequest, res: VercelResponse) {
  const action = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  const route = action && actions[action as keyof typeof actions];
  if (!route) return handleError(res, new HttpError(404, 'Unknown AI action'));
  return route(req, res);
}
