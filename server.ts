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
        'Alpine Radio channels are experiencing a brief traffic spike across models. Please click Retry in a moment.',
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

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function distToSegment(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Alpine Radio Dispatch & Tactical Briefing
  app.post('/api/gemini/dispatch', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const {
        stageName = 'Timberlane Loop',
        timePhase = 'Dawn',
        snowfallPct = 45,
        clearedPct = 0,
        drivewaysCleared = 0,
        drivewaysTotal = 3,
        comboMultiplier = 1,
        question = '',
      } = req.body ?? {};

      const userQuery = question
        ? `The driver radioed in: "${String(question).slice(0, 240)}". Respond directly as Dispatcher Clara while referencing current sector conditions.`
        : `Give a fresh cozy Alpine Radio dispatch update and neighbor request for the driver.`;

      const { data } = await generateJsonWithResilience<Record<string, unknown>>(ai, {
        contents: `Sector: ${stageName} | Time: ${timePhase} | Snowfall: ${snowfallPct}% | Cleared: ${clearedPct}% | Driveways: ${drivewaysCleared}/${drivewaysTotal} | Active Combo: x${comboMultiplier}.\n${userQuery}`,
        systemInstruction:
          'You are Dispatcher Clara on Alpine Radio 98.4 FM in a cozy low-poly snow-plowing game (Frostline Plow). Keep your tone warm, nostalgic, encouraging, and concise. Never break character. Respond in JSON.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: {
              type: Type.STRING,
              description: 'Short 3-6 word radio bulletin title.',
            },
            bulletin: {
              type: Type.STRING,
              description: '2 concise cozy sentences reporting weather, road conditions, or answering the driver.',
            },
            neighborRequest: {
              type: Type.STRING,
              description: '1 short sentence quoting a villager (e.g. Baker Emil, Clockmaker Greta) needing snow cleared.',
            },
            tacticalTip: {
              type: Type.STRING,
              description: '1 brief gameplay tip about drifting (Space), turbo (Shift), or combos.',
            },
          },
          required: ['headline', 'bulletin', 'neighborRequest', 'tacticalTip'],
        },
      });

      res.json(data);
    } catch (err) {
      const { status, message } = parseApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Gemini Storm Architect — Generates playable 3D custom village StageConfig
  app.post('/api/gemini/generate-sector', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const prompt = String(req.body?.prompt ?? '').trim().slice(0, 300);
      if (!prompt) {
        res.status(400).json({ error: 'Please enter a winter village description.' });
        return;
      }

      const { data: raw } = await generateJsonWithResilience<Record<string, unknown>>(ai, {
        contents: `Design a playable 3D isometric snow-plowing sector matching this player vision: "${prompt}".`,
        systemInstruction:
          'You are a level architect for Frostline Plow, a 3D isometric snow-plowing game on a [-24, +24] coordinate grid (X and Z). Design connected, drivable straight road segments between -19 and +19, 2-3 short driveway spurs (isDriveway: true), 3-5 deep snowdrift piles placed on roads, 4-6 cabins placed at least 5 units away from road centers, and 4-6 street lamps along road edges. startTimeOfDay: 0.0=midnight, 0.28=dawn, 0.50=noon, 0.75=golden dusk, 0.90=night. Respond strictly in JSON.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: 'Cozy 2-3 word alpine sector name.' },
            subtitle: { type: Type.STRING, description: 'Short subtitle describing weather & mood.' },
            targetClearPct: { type: Type.INTEGER, description: 'Target percentage between 75 and 88.' },
            snowDepthMultiplier: { type: Type.NUMBER, description: 'Between 0.8 and 1.4.' },
            baseSnowfall: { type: Type.NUMBER, description: 'Between 0.3 and 0.95.' },
            startTimeOfDay: { type: Type.NUMBER, description: 'Between 0.0 and 0.99.' },
            hasIcePatches: { type: Type.BOOLEAN },
            roads: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x1: { type: Type.NUMBER },
                  z1: { type: Type.NUMBER },
                  x2: { type: Type.NUMBER },
                  z2: { type: Type.NUMBER },
                  width: { type: Type.NUMBER },
                  isDriveway: { type: Type.BOOLEAN },
                  label: { type: Type.STRING },
                },
                required: ['x1', 'z1', 'x2', 'z2', 'width', 'isDriveway'],
              },
            },
            drifts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER },
                  z: { type: Type.NUMBER },
                  radius: { type: Type.NUMBER },
                  height: { type: Type.NUMBER },
                },
                required: ['x', 'z', 'radius', 'height'],
              },
            },
            cabins: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER },
                  z: { type: Type.NUMBER },
                  rotationY: { type: Type.NUMBER },
                  variant: { type: Type.INTEGER },
                },
                required: ['x', 'z', 'rotationY', 'variant'],
              },
            },
            lamps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER },
                  z: { type: Type.NUMBER },
                  rotationY: { type: Type.NUMBER },
                },
                required: ['x', 'z', 'rotationY'],
              },
            },
          },
          required: [
            'name',
            'subtitle',
            'targetClearPct',
            'snowDepthMultiplier',
            'baseSnowfall',
            'startTimeOfDay',
            'hasIcePatches',
            'roads',
            'drifts',
            'cabins',
            'lamps',
          ],
        },
      });

      const roads =
        Array.isArray(raw.roads) && raw.roads.length >= 2
          ? raw.roads.slice(0, 10).map((r: Record<string, unknown>, idx: number) => ({
              x1: clamp(Number(r.x1) || -16, -19, 19),
              z1: clamp(Number(r.z1) || 0, -19, 19),
              x2: clamp(Number(r.x2) || 16, -19, 19),
              z2: clamp(Number(r.z2) || 0, -19, 19),
              width: clamp(Number(r.width) || 4.6, 3.4, 7.5),
              isDriveway: Boolean(r.isDriveway),
              label: r.isDriveway ? String(r.label || `Cabin ${idx + 1}`).slice(0, 24) : undefined,
            }))
          : [
              { x1: -16, z1: 12, x2: 16, z2: 12, width: 4.8, isDriveway: false },
              { x1: 16, z1: 12, x2: 16, z2: -12, width: 4.8, isDriveway: false },
              { x1: 16, z1: -12, x2: -16, z2: -12, width: 4.8, isDriveway: false },
              { x1: -16, z1: -12, x2: -16, z2: 12, width: 4.8, isDriveway: false },
              { x1: 0, z1: -12, x2: 0, z2: -4, width: 3.6, isDriveway: true, label: 'Alpine Lodge' },
            ];

      const spawnRoad = roads[0];
      const spawnHeading = Math.atan2(-(spawnRoad.x2 - spawnRoad.x1), -(spawnRoad.z2 - spawnRoad.z1));

      const cabins = (Array.isArray(raw.cabins) ? raw.cabins : [])
        .slice(0, 7)
        .map((c: Record<string, unknown>) => ({
          x: clamp(Number(c.x) || 0, -25, 25),
          z: clamp(Number(c.z) || 0, -25, 25),
          rotationY: Number(c.rotationY) || 0,
          variant: (Math.abs(Math.round(Number(c.variant) || 0)) % 3) as 0 | 1 | 2,
          scale: 1.0,
        }))
        .filter((c: { x: number; z: number }) =>
          roads.every(
            (r: { x1: number; z1: number; x2: number; z2: number; width: number }) =>
              distToSegment(c.x, c.z, r.x1, r.z1, r.x2, r.z2) > r.width * 0.5 + 3.1,
          ),
        );

      const lamps = (Array.isArray(raw.lamps) ? raw.lamps : [])
        .slice(0, 8)
        .map((l: Record<string, unknown>) => ({
          x: clamp(Number(l.x) || 0, -24, 24),
          z: clamp(Number(l.z) || 0, -24, 24),
          rotationY: Number(l.rotationY) || 0,
        }))
        .filter((l: { x: number; z: number }) =>
          roads.every(
            (r: { x1: number; z1: number; x2: number; z2: number; width: number }) =>
              distToSegment(l.x, l.z, r.x1, r.z1, r.x2, r.z2) > r.width * 0.5 + 1.0,
          ),
        );

      const drifts = (Array.isArray(raw.drifts) ? raw.drifts : [])
        .slice(0, 7)
        .map((d: Record<string, unknown>) => ({
          x: clamp(Number(d.x) || 0, -19, 19),
          z: clamp(Number(d.z) || 0, -19, 19),
          radius: clamp(Number(d.radius) || 2.8, 2.0, 4.2),
          height: clamp(Number(d.height) || 1.0, 0.7, 1.35),
        }));

      const stage = {
        id: `custom-${Date.now()}`,
        index: 0,
        name: String(raw.name || 'Snowfall Hollow').slice(0, 32),
        subtitle: `AI Storm · ${String(raw.subtitle || prompt).slice(0, 46)}`,
        targetClearPct: clamp(Math.round(Number(raw.targetClearPct) || 82), 75, 88),
        snowDepthMultiplier: clamp(Number(raw.snowDepthMultiplier) || 1.05, 0.8, 1.4),
        baseSnowfall: clamp(Number(raw.baseSnowfall) || 0.65, 0.25, 0.98),
        startTimeOfDay: clamp(Number(raw.startTimeOfDay) || 0.72, 0.0, 0.99),
        dayCycleSpeed: 1 / 95,
        hasIcePatches: Boolean(raw.hasIcePatches),
        spawn: {
          x: spawnRoad.x1,
          z: spawnRoad.z1,
          heading: Number.isFinite(spawnHeading) ? spawnHeading : Math.PI,
        },
        roads,
        drifts,
        cabins,
        lamps,
        parTimeSec: 95,
        rewardBonus: 185,
      };

      res.json({ stage });
    } catch (err) {
      const { status, message } = parseApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Gemini Garage Rig Advisor (Mechanic Otto)
  app.post('/api/gemini/garage-advice', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const {
        snowBucks = 0,
        upgrades = {},
        nextStageName = 'Timberlane Loop',
        nextStageHasIce = false,
        nextStageSnowDepth = 1.0,
      } = req.body ?? {};

      const { data } = await generateJsonWithResilience<Record<string, unknown>>(ai, {
        contents: `Snow Bucks: $${snowBucks} | Current Upgrades: ${JSON.stringify(upgrades)} | Upcoming Sector: ${nextStageName} (Ice: ${nextStageHasIce}, Snow Depth: ${nextStageSnowDepth}x). Recommend the single best upgrade focus.`,
        systemInstruction:
          'You are Mechanic Otto in a warm alpine village garage. Recommend one upgrade key among bladeWidth, turboBoiler, studdedTires, heatedBlower, or alpineLamps. Keep advice warm, practical, and concise. Respond in JSON.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedUpgrade: {
              type: Type.STRING,
              description: 'One of: bladeWidth, turboBoiler, studdedTires, heatedBlower, alpineLamps',
            },
            title: { type: Type.STRING, description: 'Short 3-5 word advice header.' },
            reasoning: { type: Type.STRING, description: '2 concise sentences explaining why it helps next shift.' },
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
    console.log(`Frostline Plow server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
