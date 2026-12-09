import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Schema, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is missing. Please configure it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractReadableMessage(raw: string): string {
  // Unwrap SDK JSON error strings like {"error":{"code":503,"message":"...","status":"UNAVAILABLE"}}
  const jsonStart = raw.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart)) as {
        error?: { message?: string; code?: number; status?: string };
        message?: string;
      };
      if (parsed?.error?.message) return parsed.error.message;
      if (parsed?.message) return parsed.message;
    } catch {
      // Fall back to raw string
    }
  }
  return raw;
}

function isTransientError(raw: string): boolean {
  return /503|UNAVAILABLE|high demand|overloaded|429|RESOURCE_EXHAUSTED|500|INTERNAL|ECONNRESET|ETIMEDOUT|fetch failed/i.test(
    raw,
  );
}

function parseApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const clean = extractReadableMessage(raw);

  if (raw.includes('GEMINI_API_KEY is missing')) {
    return { status: 500, message: raw };
  }
  if (/PERMISSION_DENIED|API_KEY_INVALID|API key not valid|403/.test(raw)) {
    return {
      status: 403,
      message: 'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (/503|UNAVAILABLE|high demand|overloaded/i.test(raw)) {
    return {
      status: 503,
      message:
        'Mechanic Otto is experiencing a brief traffic spike across models. Please click Retry in a moment.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message: 'Gemini quota limit reached temporarily. Please wait a few seconds and retry.',
    };
  }
  return { status: 500, message: clean || 'Gemini request failed.' };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateJsonWithResilience<T>(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseSchema: Schema;
  },
): Promise<{ data: T; modelUsed: string }> {
  const attempts: { model: string; thinkingLevel: ThinkingLevel; delayMs: number }[] = [
    { model: PRIMARY_MODEL, thinkingLevel: ThinkingLevel.LOW, delayMs: 0 },
    { model: PRIMARY_MODEL, thinkingLevel: ThinkingLevel.LOW, delayMs: 450 + Math.random() * 250 },
    { model: FALLBACK_MODEL, thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 350 + Math.random() * 250 },
    { model: FALLBACK_MODEL, thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 900 + Math.random() * 350 },
  ];

  let lastErr: unknown = null;

  for (const step of attempts) {
    if (step.delayMs > 0) {
      await sleep(step.delayMs);
    }
    try {
      const response = await ai.models.generateContent({
        model: step.model,
        contents: params.contents,
        config: {
          thinkingConfig: { thinkingLevel: step.thinkingLevel },
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
        },
      });
      const text = (response.text ?? '{}').trim();
      return { data: JSON.parse(text) as T, modelUsed: step.model };
    } catch (err) {
      lastErr = err;
      const raw = err instanceof Error ? err.message : String(err);
      if (!isTransientError(raw)) {
        // Non-transient error (e.g. invalid API key / bad request) -> fail immediately
        throw err;
      }
    }
  }

  throw lastErr;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Gemini Garage Rig Advisor (Mechanic Otto)
  app.post('/api/gemini/garage-advice', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const {
        snowBucks = 0,
        upgrades = {},
        nextStageName = 'Ocean Drive',
        nextStageHasIce = false,
        nextStageSnowDepth = 1.0,
      } = req.body ?? {};

      const { data } = await generateJsonWithResilience<Record<string, unknown>>(ai, {
        contents: `Vice Cash: $${snowBucks} | Current Cab Upgrades: ${JSON.stringify(upgrades)} | Upcoming District: ${nextStageName} (Wet Asphalt Slicks: ${nextStageHasIce}, Tip Pace: ${nextStageSnowDepth}x). Recommend the single best upgrade focus.`,
        systemInstruction:
          'You are Mechanic Otto in a neon Vice coastal taxi garage. Recommend one upgrade key among bladeWidth (Hail & Curb Sensor), turboBoiler (Twin Nitro Boost), studdedTires (Street Sport Tires), heatedBlower (VIP Fare Meter), or alpineLamps (HID Neon Headlights). Keep advice punchy, practical, and concise. Respond in JSON.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedUpgrade: {
              type: Type.STRING,
              description: 'One of: bladeWidth, turboBoiler, studdedTires, heatedBlower, alpineLamps',
            },
            title: { type: Type.STRING, description: 'Short 3-5 word advice header.' },
            reasoning: { type: Type.STRING, description: '2 concise sentences explaining why it helps next cab shift.' },
          },
          required: ['recommendedUpgrade', 'title', 'reasoning'],
        },
      });

      res.json(data);
    } catch (err) {
      const { status, message } = parseApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vice Cab server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
