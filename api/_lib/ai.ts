import { GoogleGenAI } from '@google/genai';
import type { Schema } from '@google/genai';
import { prisma } from './prisma.js';
import { HttpError } from './auth.js';

export const AI_DAILY_LIMIT = 100;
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
  const providers = [
    {
      name: 'Gemini',
      key: process.env.GEMINI_API_KEY,
      run: async () => {
        const response = await new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! }).models.generateContent({
          model: AI_MODEL,
          contents: [{ role: 'user', parts: [{ text: opts.prompt }] }],
          config: { systemInstruction: opts.systemInstruction, responseMimeType: 'application/json', responseSchema: opts.schema, temperature: opts.temperature ?? 0.4 },
        });
        return response.text ?? '';
      },
    },
    {
      name: 'Groq',
      key: process.env.GROQ_API_KEY,
      run: () => requestOpenAiCompatible('https://api.groq.com/openai/v1/chat/completions', process.env.GROQ_API_KEY!, 'llama-3.3-70b-versatile', opts),
    },
    {
      name: 'OpenRouter',
      key: process.env.OPENROUTER_API_KEY,
      run: () => requestOpenAiCompatible('https://openrouter.ai/api/v1/chat/completions', process.env.OPENROUTER_API_KEY!, 'openrouter/free', opts),
    },
  ].filter((provider) => provider.key);

  if (providers.length === 0) throw new Error('No Gemini, Groq, or OpenRouter API key is configured.');
  for (const provider of providers) {
    try {
      return parseJson(await provider.run());
    } catch (error) {
      console.warn(`${provider.name} request failed; trying the next configured provider.`);
    }
  }
  throw new HttpError(502, 'All configured AI providers failed. Please try again.');
}

async function requestOpenAiCompatible(url: string, apiKey: string, model: string, opts: {
  systemInstruction: string; prompt: string; schema: Schema; temperature?: number;
}): Promise<string> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: opts.temperature ?? 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `${opts.systemInstruction}\nReturn valid JSON matching this schema: ${JSON.stringify(opts.schema)}` },
        { role: 'user', content: opts.prompt },
      ],
    }),
  });
  if (!response.ok) throw new Error(`${model} returned ${response.status}`);
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = body.choices?.[0]?.message?.content;
  if (!content) throw new Error(`${model} returned an empty response`);
  return content;
}

function parseJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = Math.min(...[cleaned.indexOf('{'), cleaned.indexOf('[')].filter((i) => i >= 0));
    const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
    if (!Number.isFinite(start) || end < start) throw new Error('Invalid JSON response');
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

export const clampNum = (n: unknown, min: number, max: number): number => {
  const v = typeof n === 'number' ? n : Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
};

export const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
