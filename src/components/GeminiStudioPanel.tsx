import React, { useState } from 'react';
import { Radio, Sparkles, Send, Play, AlertCircle, Loader2, X } from 'lucide-react';
import { fetchAlpineDispatch, generateCustomSector } from '../game/geminiClient';
import { GeminiDispatchResponse, HudSnapshot, StageConfig } from '../game/types';

interface GeminiStudioPanelProps {
  hud: HudSnapshot;
  isOverlay?: boolean;
  onClose?: () => void;
  onLaunchCustomStage: (stage: StageConfig) => void;
}

const SECTOR_PRESETS = [
  'Cozy alpine figure-eight village at golden dusk with deep drifts',
  'Midnight blizzard around a grand central lantern plaza with icy curves',
  'Crisp morning switchback mountain ridge with twin ski chalets',
];

export const GeminiStudioPanel: React.FC<GeminiStudioPanelProps> = ({
  hud,
  isOverlay = false,
  onClose,
  onLaunchCustomStage,
}) => {
  const [dispatchLog, setDispatchLog] = useState<GeminiDispatchResponse[]>([]);
  const [radioQuestion, setRadioQuestion] = useState('');
  const [dispatchLoading, setDispatchLoading] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  const [sectorPrompt, setSectorPrompt] = useState('');
  const [lastSectorPrompt, setLastSectorPrompt] = useState('');
  const [sectorLoading, setSectorLoading] = useState(false);
  const [sectorError, setSectorError] = useState<string | null>(null);
  const [generatedStages, setGeneratedStages] = useState<StageConfig[]>([]);

  const handleRequestDispatch = async (customQuestion?: string) => {
    setDispatchLoading(true);
    setDispatchError(null);
    try {
      const result = await fetchAlpineDispatch({
        stageName: hud.stageName,
        timePhase: hud.timePhase,
        snowfallPct: Math.round(hud.snowfallIntensity * 100),
        clearedPct: hud.clearedPct,
        drivewaysCleared: hud.drivewaysCleared,
        drivewaysTotal: hud.drivewaysTotal,
        comboMultiplier: hud.comboMultiplier,
        question: customQuestion,
      });
      setDispatchLog((prev) => [result, ...prev]);
      if (customQuestion) setRadioQuestion('');
    } catch (err) {
      setDispatchError(err instanceof Error ? err.message : 'Unable to reach Alpine Radio.');
    } finally {
      setDispatchLoading(false);
    }
  };

  const handleGenerateSector = async (promptOverride?: string) => {
    const prompt = (promptOverride ?? sectorPrompt).trim();
    if (!prompt) return;
    setLastSectorPrompt(prompt);
    setSectorLoading(true);
    setSectorError(null);
    try {
      const { stage } = await generateCustomSector(prompt);
      setGeneratedStages((prev) => [stage, ...prev]);
      if (!promptOverride) setSectorPrompt('');
    } catch (err) {
      setSectorError(err instanceof Error ? err.message : 'Unable to generate custom sector.');
    } finally {
      setSectorLoading(false);
    }
  };

  return (
    <div
      className={
        isOverlay
          ? 'fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-slate-700 bg-slate-900 shadow-2xl'
          : 'rounded-2xl border border-slate-700/85 bg-slate-900/92 p-5 shadow-2xl md:p-6'
      }
    >
      {isOverlay && (
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-amber-400" />
            <span className="font-display text-base font-bold text-slate-50">
              Alpine Radio & Storm Architect
            </span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
              aria-label="Close Gemini Studio"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      <div
        className={
          isOverlay
            ? 'cozy-scrollbar flex-1 space-y-5 overflow-y-scroll p-5'
            : 'grid grid-cols-1 gap-5 lg:grid-cols-2'
        }
      >
        {/* 1. Gemini Alpine Radio Dispatch */}
        <section className="flex flex-col rounded-xl border border-slate-800 bg-slate-950/75 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-amber-400" />
              <h3 className="font-display text-base font-bold text-slate-100">
                Alpine Radio 98.4 FM (Gemini)
              </h3>
            </div>
            <button
              type="button"
              disabled={dispatchLoading}
              onClick={() => void handleRequestDispatch()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
            >
              {dispatchLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Radio className="h-3.5 w-3.5" />
              )}
              <span>Tune Briefing</span>
            </button>
          </div>

          <p className="mt-1.5 text-xs text-slate-400">
            Live weather reports, neighbor snow-clearing requests, and tactical tips from
            Dispatcher Clara for <span className="text-slate-200">{hud.stageName}</span>.
          </p>

          {/* Ask Clara input */}
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (radioQuestion.trim()) {
                void handleRequestDispatch(radioQuestion.trim());
              }
            }}
          >
            <input
              type="text"
              value={radioQuestion}
              onChange={(e) => setRadioQuestion(e.target.value)}
              placeholder="Radio Clara (e.g. Any icy roads ahead?)"
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={dispatchLoading || !radioQuestion.trim()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 hover:border-amber-400 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5 text-amber-400" />
            </button>
          </form>

          {dispatchError && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-950/50 p-2.5 text-xs text-rose-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                <span>{dispatchError}</span>
              </div>
              <button
                type="button"
                disabled={dispatchLoading}
                onClick={() => void handleRequestDispatch(radioQuestion.trim() || undefined)}
                className="shrink-0 rounded bg-rose-500/25 px-2.5 py-1 text-[11px] font-bold text-rose-100 hover:bg-rose-500/40"
              >
                Retry
              </button>
            </div>
          )}

          {/* Scrollable Dispatch Log */}
          <div className="cozy-scrollbar mt-3 max-h-56 space-y-2.5 overflow-y-scroll pr-1">
            {dispatchLog.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-800 p-3 text-xs text-slate-500">
                Click <strong>Tune Briefing</strong> or send a radio message to hear live reports
                from Alpine Radio.
              </div>
            ) : (
              dispatchLog.map((item, idx) => (
                <div
                  key={idx}
                  className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-900/90 p-3 text-xs"
                >
                  <div className="font-display font-bold text-amber-300">{item.headline}</div>
                  <p className="leading-relaxed text-slate-200">{item.bulletin}</p>
                  <div className="rounded bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-emerald-300">
                    Neighbor Request: {item.neighborRequest}
                  </div>
                  <div className="text-[11px] text-sky-300">Tip: {item.tacticalTip}</div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* 2. Gemini Storm Architect — Custom 3D Sector Generator */}
        <section className="flex flex-col rounded-xl border border-slate-800 bg-slate-950/75 p-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-400" />
            <h3 className="font-display text-base font-bold text-slate-100">
              Storm Architect (Gemini 3D Sectors)
            </h3>
          </div>

          <p className="mt-1.5 text-xs text-slate-400">
            Describe any winter village layout, time of day, and snowstorm—Gemini builds a
            playable 3D deformable sector on the fly.
          </p>

          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void handleGenerateSector();
            }}
          >
            <input
              type="text"
              value={sectorPrompt}
              onChange={(e) => setSectorPrompt(e.target.value)}
              placeholder="Describe your snowy village..."
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sectorLoading || !sectorPrompt.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              {sectorLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>Build</span>
            </button>
          </form>

          {/* Preset Prompts */}
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {SECTOR_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                disabled={sectorLoading}
                onClick={() => void handleGenerateSector(preset)}
                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-left text-[11px] text-slate-300 hover:border-sky-400/70 hover:text-sky-200 disabled:opacity-50"
              >
                + {preset.slice(0, 36)}...
              </button>
            ))}
          </div>

          {sectorError && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-950/50 p-2.5 text-xs text-rose-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                <span>{sectorError}</span>
              </div>
              {lastSectorPrompt && (
                <button
                  type="button"
                  disabled={sectorLoading}
                  onClick={() => void handleGenerateSector(lastSectorPrompt)}
                  className="shrink-0 rounded bg-rose-500/25 px-2.5 py-1 text-[11px] font-bold text-rose-100 hover:bg-rose-500/40"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {/* Generated Sectors List */}
          <div className="cozy-scrollbar mt-3 max-h-44 space-y-2 overflow-y-scroll pr-1">
            {generatedStages.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-800 p-3 text-xs text-slate-500">
                Generated 3D sectors appear here ready to plow.
              </div>
            ) : (
              generatedStages.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-sky-500/35 bg-slate-900/90 p-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold text-sky-200">
                      {st.name}
                    </div>
                    <div className="truncate text-[11px] text-slate-400">{st.subtitle}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchCustomStage(st)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Plow</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
