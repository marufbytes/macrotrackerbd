import { GoogleGenAI } from '@google/genai';
import type { Schema } from '@google/genai';
import { prisma } from './prisma.js';
import { HttpError } from './auth.js';

export const AI_DAILY_LIMIT = 15;
export const AI_MODEL = 'gemini-3.5-flash-lite';

/** Reserve one request from today's shared AI quota. Throws 429 when exhausted. */
export async function reserveQuota(userId: string, date: string): Promise<void> {
  try {
    await prisma.aiUsage.create({ data: { userId, date, count: 1 } });
    return;
  } catch {
    // row already exists for today -> conditional increment below
  }
  const updated = await prisma.aiUsage.updateMany({
    where: { userId, date, count: { lt: AI_DAILY_LIMIT } },
    data: { count: { increment: 1 } },
  });
  if (updated.count === 0) {
    throw new HttpError(429, `Daily AI limit reached (${AI_DAILY_LIMIT} requests/day). Try again tomorrow.`);
  }
}

export async function refundQuota(userId: string, date: string): Promise<void> {
  await prisma.aiUsage
    .updateMany({ where: { userId, date, count: { gt: 0 } }, data: { count: { decrement: 1 } } })
    .catch(() => undefined);
}

export function getGemini(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');
  return new GoogleGenAI({ apiKey });
}

/** Calls Gemini with a strict JSON response schema and returns the parsed JSON. */
export async function generateJson(opts: {
  systemInstruction: string;
  prompt: string;
  schema: Schema;
  temperature?: number;
}): Promise<unknown> {
  const response = await getGemini().models.generateContent({
    model: AI_MODEL,
    contents: [{ role: 'user', parts: [{ text: opts.prompt }] }],
    config: {
      systemInstruction: opts.systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: opts.schema,
      temperature: opts.temperature ?? 0.4,
    },
  });
  try {
    return JSON.parse(response.text ?? 'null');
  } catch {
    throw new HttpError(502, 'Gemini returned an invalid response. Please try again.');
  }
}

export const clampNum = (n: unknown, min: number, max: number): number => {
  const v = typeof n === 'number' ? n : Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
};

export const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
