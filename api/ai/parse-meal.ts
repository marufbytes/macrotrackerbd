import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Type } from '@google/genai';
import { refundQuota, reserveQuota } from '../_lib/ai.js';
import { HttpError, handleError, methodNotAllowed, requireUserId, todayString } from '../_lib/auth.js';

export const config = { api: { bodyParser: { sizeLimit: '6mb' } } };

const MODEL = 'gemini-3.5-flash-lite';
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snacks', 'snacks_night'] as const;
const MAX_TEXT = 1000;
const MAX_IMAGE_B64 = 5_000_000;

const SYSTEM_PROMPT = `You are a nutrition assistant for a Bangladeshi calorie tracker.
The user describes what they ate in English, Bangla, or Banglish (Bangla written in English letters, e.g. "2 cup bhaat, 1 piece rui mach, r dal"), and/or sends a photo of a plate.
Identify every distinct food item and return a JSON array of items.

For each item:
- foodName: a clean English food name only, with no quantity, serving unit, or parenthetical text. Examples: "Steamed rice", "Rui mach curry", "Mosur dal". Use common Bangladeshi names.
- mealType: one of breakfast, lunch, dinner, snacks, snacks_night. Choose snacks_night when the user says night snack; otherwise use any stated meal or infer from the food, defaulting to lunch.
- calories, protein, carbs, fat: nutrition for ONE unit of the portion in foodName (kcal and grams), realistic for Bangladeshi home/restaurant portions (e.g. 1 cup cooked rice ~ 200 kcal, 1 medium piece rui curry ~ 150 kcal, 1 bowl dal ~ 120 kcal, 1 roti ~ 100 kcal, 1 egg ~ 78 kcal).
- quantity: how many of that unit were eaten (e.g. "2 cup bhaat" -> quantity 2). Default 1. Use fractions when appropriate.
- isLiquid: true for drinks including cha, coffee, juice, milk, lassi, borhani, sharbat, and dab; false for solid foods.
- amount: amount for one quantity, in ml for liquids or grams for solids. Use the exact amount stated, otherwise use a typical serving (150 ml tea/coffee, 250 ml drinks, 150 g rice, 80 g fish/meat, 180 g burger).
- size: small, medium, or large. Default to medium unless specified.
"r" / "ar" / "and" means "and". If given a photo of a plate, estimate the visible portions.
If nothing edible can be identified return an empty array. Output only JSON.`;

interface ParsedItem {
  foodName: string;
  mealType: (typeof MEAL_TYPES)[number];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  quantity: number;
  isLiquid: boolean;
  amount: number;
  size: 'small' | 'medium' | 'large';
}

const clamp = (n: unknown, min: number, max: number): number => {
  const v = typeof n === 'number' ? n : Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
};
const r1 = (n: number) => Math.round(n * 10) / 10;

function sanitize(raw: unknown): ParsedItem[] {
  if (!Array.isArray(raw)) return [];
  const items: ParsedItem[] = [];
  for (const it of raw.slice(0, 30)) {
    if (!it || typeof it !== 'object') continue;
    const o = it as Record<string, unknown>;
    const name = typeof o.foodName === 'string' ? o.foodName.trim().replace(/\s*\([^)]*\)\s*$/, '').slice(0, 120) : '';
    if (!name) continue;
    const mealType = (MEAL_TYPES as readonly string[]).includes(String(o.mealType))
      ? (o.mealType as ParsedItem['mealType'])
      : 'lunch';
    items.push({
      foodName: name,
      mealType,
      calories: r1(clamp(o.calories, 0, 5000)),
      protein: r1(clamp(o.protein, 0, 500)),
      carbs: r1(clamp(o.carbs, 0, 1000)),
      fat: r1(clamp(o.fat, 0, 500)),
      quantity: r1(clamp(o.quantity ?? 1, 0.1, 50)) || 1,
      isLiquid: o.isLiquid === true,
      amount: Math.round(clamp(o.amount, 1, 10000)),
      size: o.size === 'small' || o.size === 'large' ? o.size : 'medium',
    });
  }
  return items;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  let reserved: { userId: string; date: string } | null = null;
  try {
    const userId = requireUserId(req);

    const body = req.body ?? {};
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const imageBase64 =
      typeof body.imageBase64 === 'string' ? body.imageBase64.replace(/^data:[^;]+;base64,/, '') : '';
    const mimeType = typeof body.mimeType === 'string' && body.mimeType ? body.mimeType : 'image/jpeg';
    if (!text && !imageBase64) throw new HttpError(400, 'Provide text and/or imageBase64');
    if (text.length > MAX_TEXT) throw new HttpError(400, `text is too long (max ${MAX_TEXT} characters)`);
    if (imageBase64 && !/^image\/(jpeg|png|webp|heic|heif)$/.test(mimeType)) {
      throw new HttpError(400, 'Unsupported mimeType');
    }
    if (imageBase64.length > MAX_IMAGE_B64) throw new HttpError(413, 'Image is too large');

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not set');

    const date = todayString();
    await reserveQuota(userId, date);
    reserved = { userId, date };

    const parts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[] = [];
    if (imageBase64) parts.push({ inlineData: { mimeType, data: imageBase64 } });
    parts.push({
      text: text ? `Meal description: ${text}` : 'Identify the foods on this plate and estimate the portions.',
    });

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [{ role: 'user', parts }],
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              foodName: { type: Type.STRING },
              mealType: { type: Type.STRING, enum: [...MEAL_TYPES] },
              calories: { type: Type.NUMBER },
              protein: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              fat: { type: Type.NUMBER },
              quantity: { type: Type.NUMBER },
              isLiquid: { type: Type.BOOLEAN },
              amount: { type: Type.NUMBER },
              size: { type: Type.STRING, enum: ['small', 'medium', 'large'] },
            },
            required: ['foodName', 'mealType', 'calories', 'protein', 'carbs', 'fat', 'quantity', 'isLiquid', 'amount', 'size'],
            propertyOrdering: ['foodName', 'mealType', 'calories', 'protein', 'carbs', 'fat', 'quantity', 'isLiquid', 'amount', 'size'],
          },
        },
        temperature: 0.2,
      },
    });

    let parsed: unknown;
    try {
      parsed = JSON.parse(response.text ?? '[]');
    } catch {
      throw new HttpError(502, 'Gemini returned an invalid response. Please try again.');
    }
    return res.status(200).json({ items: sanitize(parsed) });
  } catch (err) {
    if (reserved) await refundQuota(reserved.userId, reserved.date);
    if (!(err instanceof HttpError)) {
      console.error(err);
      return res.status(502).json({ error: 'Gemini service failed. Please try again.' });
    }
    return handleError(res, err);
  }
}
