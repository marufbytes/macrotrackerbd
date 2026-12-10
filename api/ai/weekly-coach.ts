import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Type } from '@google/genai';
import { prisma } from '../_lib/prisma.js';
import { HttpError, handleError, isDate, methodNotAllowed, requireUserId, todayString } from '../_lib/auth.js';
import { generateJson, refundQuota, reserveQuota, str } from '../_lib/ai.js';

const SYSTEM_PROMPT = `You are a friendly, practical nutrition coach for people in Bangladesh.
You receive a 7-day summary of one user's real food log (per day and per meal: calories, protein, carbs, fat, and foods), their profile and recent weight entries.
Write 3 to 4 short, specific, actionable habit tips grounded in THEIR actual patterns, such as low breakfast protein, heavy carbs at dinner, too much rice, skipped meals, few vegetables, too little or too much overall versus target, or inconsistent logging.
Suggest realistic local swaps (e.g. add an egg or dal to breakfast, smaller bhaat portion plus more shobji, mach/murgi instead of fried snacks).
Each tip has: a short title (max 6 words), an "insight" (one sentence citing their data), and an "action" (one sentence, something to do this week). Also give a one-sentence overall "summary".
If little data is logged, say so briefly and give tips on consistent logging. Never give medical advice. Output only JSON.`;

const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks', 'snacks_night'];
const r0 = Math.round;

const addDays = (date: string, delta: number): string => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  let reserved: { userId: string; date: string } | null = null;
  try {
    const userId = requireUserId(req);
    const q = Array.isArray(req.query.today) ? req.query.today[0] : req.query.today;
    const today = isDate(q) ? q : todayString();
    const from = addDays(today, -6);

    const [profile, logs, weights] = await Promise.all([
      prisma.profile.findUnique({ where: { userId } }),
      prisma.dailyLog.findMany({
        where: { userId, date: { gte: from, lte: today } },
        include: { meals: { orderBy: { createdAt: 'asc' } } },
        orderBy: { date: 'asc' },
      }),
      prisma.weightLog.findMany({
        where: { userId, date: { gte: addDays(today, -29), lte: today } },
        orderBy: { date: 'asc' },
      }),
    ]);

    const byDate = new Map(logs.map((l) => [l.date, l]));
    const lines: string[] = [];
    let loggedDays = 0;
    for (let i = 0; i < 7; i++) {
      const date = addDays(from, i);
      const log = byDate.get(date);
      if (!log || log.meals.length === 0) {
        lines.push(`${date}: nothing logged`);
        continue;
      }
      loggedDays++;
      const parts = MEALS.map((slot) => {
        const items = log.meals.filter((m) => m.mealType === slot);
        if (items.length === 0) return `${slot}: none`;
        const t = items.reduce(
          (s, m) => ({
            c: s.c + m.calories * m.quantity,
            p: s.p + m.protein * m.quantity,
            cb: s.cb + m.carbs * m.quantity,
            f: s.f + m.fat * m.quantity,
          }),
          { c: 0, p: 0, cb: 0, f: 0 },
        );
        const foods = items.map((m) => `${m.foodName} x${m.quantity}`).join('; ');
        return `${slot}: ${r0(t.c)} kcal, P${r0(t.p)} C${r0(t.cb)} F${r0(t.f)} g [${foods}]`;
      });
      lines.push(`${date}: ${parts.join(' | ')}`);
    }

    if (loggedDays === 0) throw new HttpError(400, 'Log some meals first — no food logged in the last 7 days.');

    const profileLine = profile
      ? `Profile: ${profile.age}y ${profile.gender}, ${profile.heightCm}cm, ${profile.weightKg}kg, goal ${profile.goal}, target ${profile.targetCalories} kcal/day`
      : 'Profile: not set';
    const weightLine = weights.length
      ? `Weights: ${weights.map((w) => `${w.date}=${w.weightKg}kg`).join(', ')}`
      : 'Weights: none logged';

    const date = todayString();
    await reserveQuota(userId, date);
    reserved = { userId, date };

    const raw = await generateJson({
      systemInstruction: SYSTEM_PROMPT,
      prompt: `${profileLine}\n${weightLine}\nDays logged: ${loggedDays}/7\n\n${lines.join('\n')}`,
      temperature: 0.5,
      schema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          tips: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                insight: { type: Type.STRING },
                action: { type: Type.STRING },
              },
              required: ['title', 'insight', 'action'],
            },
          },
        },
        required: ['summary', 'tips'],
      },
    });

    const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const tips = (Array.isArray(o.tips) ? o.tips : [])
      .slice(0, 4)
      .map((t) => {
        const r = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
        return { title: str(r.title, 80), insight: str(r.insight, 300), action: str(r.action, 300) };
      })
      .filter((t) => t.title && t.action);

    return res.status(200).json({ summary: str(o.summary, 300), tips, loggedDays });
  } catch (err) {
    if (reserved) await refundQuota(reserved.userId, reserved.date);
    if (!(err instanceof HttpError)) {
      console.error(err);
      return res.status(502).json({ error: 'Gemini service failed. Please try again.' });
    }
    return handleError(res, err);
  }
}
