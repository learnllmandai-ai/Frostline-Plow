import { GeminiGarageAdviceResponse, UpgradeLevels } from './types';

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

export function fetchGarageAdvice(payload: {
  snowBucks: number;
  upgrades: UpgradeLevels;
  nextStageName: string;
  nextStageHasIce: boolean;
  nextStageSnowDepth: number;
}): Promise<GeminiGarageAdviceResponse> {
  return postJson<GeminiGarageAdviceResponse>('/api/gemini/garage-advice', payload);
}
