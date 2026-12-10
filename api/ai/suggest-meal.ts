import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Type } from '@google/genai';
import { HttpError, handleError, methodNotAllowed, num, requireUserId, todayString } from '../_lib/auth.js';
import { clampNum, generateJson, refundQuota, reserveQuota, str } from '../_lib/ai.js';

const SYSTEM_PROMPT = `You are a practical Bangladeshi nutrition assistant.
Suggest realistic meals a person in Bangladesh can cook or buy with common local ingredients (bhaat, ruti, dal, dim, mach, murgi, shobji, bhorta, khichuri, etc.) at current bazar prices, in BDT.
Rules:
- Total cost of ONE suggested meal must stay within the user's budget.
- Aim to fit the remaining calories and prioritise reaching the remaining protein; never wildly exceed the calories.
- Give 3 distinct meal ideas. Each has a short English name (Bangla/Banglish name in parentheses is fine), a one-line description, approximate calories, protein, estimated cost in BDT, and the ingredient/portion list.
- Also give a short bazar checklist (max 10 items) of what to buy for these meals with rough BDT cost each and a quantity (e.g. "Eggs, 4 pcs").
- Keep text short, friendly and practical. Output only JSON.`;

interface Meal {
  name: string;
  description: string;
  calories: number;
  protein: number;
  costBdt: number;
  ingredients: string[];
}
interface BazarItem {
  item: string;
  quantity: string;
  costBdt: number;
}

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  let reserved: { userId: string; date: string } | null = null;
  try {
    const userId = requireUserId(req);
    const b = req.body ?? {};
    const remainingCalories = Math.round(clampNum(num(b.remainingCalories, 'remainingCalories'), 0, 10000));
    const remainingProtein = Math.round(clampNum(num(b.remainingProtein, 'remainingProtein'), 0, 1000));
    const budgetBdt = num(b.budgetBdt, 'budgetBdt');
    if (budgetBdt < 20 || budgetBdt > 10000) throw new HttpError(400, 'budgetBdt must be between 20 and 10000');

    const date = todayString();
    await reserveQuota(userId, date);
    reserved = { userId, date };

    const raw = await generateJson({
      systemInstruction: SYSTEM_PROMPT,
      prompt: `Budget per meal: ${Math.round(budgetBdt)} BDT\nRemaining calories today: ${remainingCalories} kcal\nRemaining protein today: ${remainingProtein} g`,
      temperature: 0.6,
      schema: {
        type: Type.OBJECT,
        properties: {
          meals: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                calories: { type: Type.NUMBER },
                protein: { type: Type.NUMBER },
                costBdt: { type: Type.NUMBER },
                ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['name', 'description', 'calories', 'protein', 'costBdt', 'ingredients'],
            },
          },
          bazarChecklist: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                item: { type: Type.STRING },
                quantity: { type: Type.STRING },
                costBdt: { type: Type.NUMBER },
              },
              required: ['item', 'quantity', 'costBdt'],
            },
          },
          note: { type: Type.STRING },
        },
        required: ['meals', 'bazarChecklist'],
      },
    });

    const o = rec(raw);
    const meals: Meal[] = arr(o.meals)
      .slice(0, 5)
      .map((m) => {
        const r = rec(m);
        return {
          name: str(r.name, 100),
          description: str(r.description, 240),
          calories: Math.round(clampNum(r.calories, 0, 5000)),
          protein: Math.round(clampNum(r.protein, 0, 500)),
          costBdt: Math.round(clampNum(r.costBdt, 0, 100000)),
          ingredients: arr(r.ingredients).slice(0, 15).map((i) => str(i, 80)).filter(Boolean),
        };
      })
      .filter((m) => m.name);
    const bazarChecklist: BazarItem[] = arr(o.bazarChecklist)
      .slice(0, 15)
      .map((i) => {
        const r = rec(i);
        return { item: str(r.item, 80), quantity: str(r.quantity, 40), costBdt: Math.round(clampNum(r.costBdt, 0, 100000)) };
      })
      .filter((i) => i.item);

    return res.status(200).json({ meals, bazarChecklist, note: str(o.note, 240) });
  } catch (err) {
    if (reserved) await refundQuota(reserved.userId, reserved.date);
    if (!(err instanceof HttpError)) {
      console.error(err);
      return res.status(502).json({ error: 'Gemini service failed. Please try again.' });
    }
    return handleError(res, err);
  }
}
