import {
  GeminiDispatchResponse,
  GeminiGarageAdviceResponse,
  StageConfig,
  UpgradeLevels,
} from './types';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function fetchAlpineDispatch(payload: {
  stageName: string;
  timePhase: string;
  snowfallPct: number;
  clearedPct: number;
  drivewaysCleared: number;
  drivewaysTotal: number;
  comboMultiplier: number;
  question?: string;
}): Promise<GeminiDispatchResponse> {
  return postJson<GeminiDispatchResponse>('/api/gemini/dispatch', payload);
}

export function generateCustomSector(prompt: string): Promise<{ stage: StageConfig }> {
  return postJson<{ stage: StageConfig }>('/api/gemini/generate-sector', { prompt });
}

export function fetchGarageAdvice(payload: {
  snowBucks: number;
  upgrades: UpgradeLevels;
  nextStageName: string;
  nextStageHasIce: boolean;
  nextStageSnowDepth: number;
}): Promise<GeminiGarageAdviceResponse> {
  return postJson<GeminiGarageAdviceResponse>('/api/gemini/garage-advice', payload);
}
