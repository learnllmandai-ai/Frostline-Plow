import React, { useState } from 'react';
import { Wrench, ArrowRight, RotateCcw, Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { fetchGarageAdvice } from '../game/geminiClient';
import { UPGRADE_DEFS, getUpgradeCost } from '../game/persistence';
import { STAGES } from '../game/stages';
import { GeminiGarageAdviceResponse, UpgradeKey, UpgradeLevels } from '../game/types';

interface GarageModalProps {
  snowBucks: number;
  upgrades: UpgradeLevels;
  nextStageIndex: number;
  nextStageName: string;
  canStartNextStage: boolean;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onContinue: () => void;
  onReturnTitle: () => void;
}

export const GarageModal: React.FC<GarageModalProps> = ({
  snowBucks,
  upgrades,
  nextStageIndex,
  nextStageName,
  canStartNextStage,
  onBuyUpgrade,
  onContinue,
  onReturnTitle,
}) => {
  const [advice, setAdvice] = useState<GeminiGarageAdviceResponse | null>(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);

  const handleAskOtto = async () => {
    setAdviceLoading(true);
    setAdviceError(null);
    const nextStage = STAGES[nextStageIndex] ?? STAGES[0];
    try {
      const res = await fetchGarageAdvice({
        snowBucks,
        upgrades,
        nextStageName: nextStage.name,
        nextStageHasIce: nextStage.hasIcePatches,
        nextStageSnowDepth: nextStage.snowDepthMultiplier,
      });
      setAdvice(res);
    } catch (err) {
      setAdviceError(err instanceof Error ? err.message : 'Unable to reach Mechanic Otto.');
    } finally {
      setAdviceLoading(false);
    }
  };

  return (
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-950/30 p-4 pb-20 md:p-6 md:pb-20">
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col justify-between gap-6">
        {/* Top-Left Garage Banner keeping center-top 3D truck preview clear */}
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div className="rounded-xl border border-slate-700/90 bg-slate-900/92 px-4 py-2.5 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-amber-400 uppercase">
            <Wrench className="h-3.5 w-3.5" />
            <span>Alpine Village Garage</span>
          </div>
          <div className="font-display text-lg font-bold text-slate-50">
            Outfitting &amp; Rig Upgrades
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={adviceLoading}
            onClick={() => void handleAskOtto()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/50 bg-slate-900/92 px-3.5 py-2.5 text-xs font-bold text-sky-200 shadow-xl transition-colors hover:border-sky-400 hover:bg-slate-800 disabled:opacity-60"
          >
            {adviceLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
            ) : (
              <Sparkles className="h-4 w-4 text-sky-400" />
            )}
            <span>Ask Mechanic Otto (Gemini)</span>
          </button>

          <div className="rounded-xl border border-emerald-500/40 bg-slate-900/92 px-4 py-2 text-right shadow-xl">
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Available Funds
            </div>
            <div className="font-mono-num text-xl font-bold text-emerald-300">
              ${snowBucks}
            </div>
          </div>
        </div>
      </div>

        {/* Bottom Dock Garage Cards */}
        <div className="mx-auto w-full max-w-5xl shrink-0 rounded-2xl border border-slate-700/90 bg-slate-900/94 p-4 shadow-2xl md:p-5">
        {advice && (
          <div className="mb-3 rounded-xl border border-sky-500/40 bg-sky-950/40 px-4 py-2.5 text-xs">
            <div className="font-display font-bold text-sky-300">
              Mechanic Otto recommends: {advice.title}
            </div>
            <p className="mt-0.5 text-slate-200">{advice.reasoning}</p>
          </div>
        )}

        {adviceError && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-2 text-xs text-rose-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{adviceError}</span>
            </div>
            <button
              type="button"
              disabled={adviceLoading}
              onClick={() => void handleAskOtto()}
              className="shrink-0 rounded bg-rose-500/25 px-2.5 py-1 text-[11px] font-bold text-rose-100 hover:bg-rose-500/40"
            >
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {UPGRADE_DEFS.map((def) => {
            const level = upgrades[def.key] ?? 0;
            const isMax = level >= def.maxLevel;
            const cost = getUpgradeCost(def, level);
            const canAfford = !isMax && snowBucks >= cost;
            const isRecommended = advice?.recommendedUpgrade === def.key;

            return (
              <div
                key={def.key}
                className={`flex flex-col justify-between rounded-xl border p-3 ${
                  isRecommended
                    ? 'border-sky-400 bg-sky-950/35'
                    : 'border-slate-700/80 bg-slate-800/85'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-sm font-bold text-slate-100">
                      {def.name}
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-amber-300">
                      Lv.{level}/{def.maxLevel}
                    </span>
                  </div>

                  <div className="mt-1.5 flex gap-1">
                    {Array.from({ length: def.maxLevel }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 flex-1 rounded-sm ${
                          idx < level ? 'bg-amber-400' : 'bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>

                  <p className="mt-2 text-[11px] leading-snug text-slate-300">
                    {def.tagline}
                  </p>
                </div>

                <div className="mt-3">
                  <div className="mb-1.5 font-mono-num text-[11px] font-semibold text-sky-300">
                    {def.statLabel(level)}
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyUpgrade(def.key)}
                    className={`w-full rounded-lg px-2.5 py-1.5 font-mono-num text-xs font-bold transition-colors ${
                      isMax
                        ? 'cursor-default bg-emerald-500/20 text-emerald-300'
                        : canAfford
                          ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                          : 'cursor-not-allowed bg-slate-700 text-slate-400'
                    }`}
                  >
                    {isMax ? 'MAXED' : `Upgrade · $${cost}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
          <button
            type="button"
            onClick={onReturnTitle}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Title Menu</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 font-display text-sm font-bold text-slate-950 shadow-lg hover:bg-amber-400"
          >
            <span>
              {canStartNextStage ? `Launch ${nextStageName}` : `Replay ${nextStageName}`}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        </div>
      </div>
    </div>
  );
};
