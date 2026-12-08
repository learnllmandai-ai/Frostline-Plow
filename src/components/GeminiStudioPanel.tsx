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
          ? 'fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-cyan-300 bg-white shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900'
          : 'rounded-2xl border border-cyan-300/80 bg-white/95 p-5 shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900/92 md:p-6'
      }
    >
      {isOverlay && (
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-amber-500 dark:text-amber-400" />
            <span className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
              Alpine Radio &amp; Storm Architect
            </span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-slate-100 text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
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
        <section className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-amber-500 dark:text-amber-400" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Alpine Radio 98.4 FM
              </h3>
            </div>
            <button
              type="button"
              disabled={dispatchLoading}
              onClick={() => void handleRequestDispatch()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-slate-950 hover:brightness-105 disabled:opacity-60"
            >
              {dispatchLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Radio className="h-3.5 w-3.5" />
              )}
              <span>Tune Briefing</span>
            </button>
          </div>

          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            Live weather reports, neighbor requests, and tips from Dispatcher Clara for{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{hud.stageName}</span>.
          </p>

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
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={dispatchLoading || !radioQuestion.trim()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-amber-400 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              <Send className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
            </button>
          </form>

          {dispatchError && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-rose-400/50 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                <span>{dispatchError}</span>
              </div>
              <button
                type="button"
                disabled={dispatchLoading}
                onClick={() => void handleRequestDispatch(radioQuestion.trim() || undefined)}
                className="shrink-0 rounded bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold hover:bg-rose-500/35"
              >
                Retry
              </button>
            </div>
          )}

          <div className="cozy-scrollbar mt-3 max-h-56 space-y-2.5 overflow-y-scroll pr-1">
            {dispatchLog.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500 dark:border-slate-800">
                Click <strong>Tune Briefing</strong> or send a radio message to hear live reports
                from Alpine Radio.
              </div>
            ) : (
              dispatchLog.map((item, idx) => (
                <div
                  key={idx}
                  className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="font-display font-bold text-amber-600 dark:text-amber-300">
                    {item.headline}
                  </div>
                  <p className="leading-relaxed text-slate-700 dark:text-slate-200">
                    {item.bulletin}
                  </p>
                  <div className="rounded bg-teal-50 px-2.5 py-1.5 text-[11px] text-teal-800 dark:bg-slate-950/70 dark:text-teal-300">
                    Neighbor Request: {item.neighborRequest}
                  </div>
                  <div className="text-[11px] text-cyan-700 dark:text-cyan-300">
                    Tip: {item.tacticalTip}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* 2. Gemini Storm Architect — Custom 3D Sector Generator */}
        <section className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Storm Architect (3D Sectors)
            </h3>
          </div>

          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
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
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={sectorLoading || !sectorPrompt.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-teal-400 to-cyan-400 px-3.5 py-2 text-xs font-bold whitespace-nowrap text-slate-950 hover:brightness-105 disabled:opacity-50"
            >
              {sectorLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>Build</span>
            </button>
          </form>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {SECTOR_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                disabled={sectorLoading}
                onClick={() => void handleGenerateSector(preset)}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-left text-[11px] text-slate-700 hover:border-cyan-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-cyan-200"
              >
                + {preset.slice(0, 36)}...
              </button>
            ))}
          </div>

          {sectorError && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-rose-400/50 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                <span>{sectorError}</span>
              </div>
              {lastSectorPrompt && (
                <button
                  type="button"
                  disabled={sectorLoading}
                  onClick={() => void handleGenerateSector(lastSectorPrompt)}
                  className="shrink-0 rounded bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold hover:bg-rose-500/35"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          <div className="cozy-scrollbar mt-3 max-h-44 space-y-2 overflow-y-scroll pr-1">
            {generatedStages.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500 dark:border-slate-800">
                Generated 3D sectors appear here ready to plow.
              </div>
            ) : (
              generatedStages.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-cyan-300 bg-white p-2.5 dark:border-cyan-500/35 dark:bg-slate-900"
                >
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold text-cyan-700 dark:text-cyan-200">
                      {st.name}
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {st.subtitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchCustomStage(st)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-slate-950 hover:brightness-105"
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
