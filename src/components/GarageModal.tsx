import React, { useState } from 'react';
import {
  Wrench,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Loader2,
  AlertCircle,
  Palette,
  Lock,
  Check,
  Play,
} from 'lucide-react';
import { fetchGarageAdvice } from '../game/geminiClient';
import {
  PAINT_LIVERIES,
  UPGRADE_DEFS,
  getUpgradeCost,
} from '../game/persistence';
import { STAGES } from '../game/stages';
import {
  GeminiGarageAdviceResponse,
  PaintLiveryId,
  UpgradeKey,
  UpgradeLevels,
} from '../game/types';

interface GarageModalProps {
  snowBucks: number;
  upgrades: UpgradeLevels;
  unlockedPaints: PaintLiveryId[];
  selectedPaint: PaintLiveryId;
  nextStageIndex: number;
  nextStageName: string;
  canStartNextStage: boolean;
  isPausedShift?: boolean;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectPaint: (paintId: PaintLiveryId) => void;
  onContinue: () => void;
  onBackToPause?: () => void;
  onReturnTitle: () => void;
}

const PAINT_HINT_LEVEL: Partial<Record<PaintLiveryId, number>> = {
  'aurora-teal': 2,
  'alpine-cyan': 5,
  'crimson-rescue': 9,
  'glacier-pearl': 13,
  'starlight-violet': 17,
  'pine-emerald': 21,
};

export const GarageModal: React.FC<GarageModalProps> = ({
  snowBucks,
  upgrades,
  unlockedPaints,
  selectedPaint,
  nextStageIndex,
  nextStageName,
  canStartNextStage,
  isPausedShift = false,
  onBuyUpgrade,
  onSelectPaint,
  onContinue,
  onBackToPause,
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
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-900/25 p-4 pb-20 dark:bg-slate-950/35 md:p-6 md:pb-20">
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col justify-between gap-6">
        {/* Top-Left Garage Banner keeping center-top 3D truck preview clear */}
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
          <div className="rounded-xl border border-cyan-300/80 bg-white/94 px-4 py-2.5 shadow-xl dark:border-cyan-500/40 dark:bg-slate-900/92">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-teal-700 uppercase dark:text-teal-300">
              <Wrench className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
              <span>Alpine Village Garage &amp; Paint Bay</span>
            </div>
            <div className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
              Outfitting &amp; Rig Liveries
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={adviceLoading}
              onClick={() => void handleAskOtto()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-white/94 px-3.5 py-2.5 text-xs font-bold whitespace-nowrap text-cyan-800 shadow-xl transition-colors hover:border-cyan-500 dark:border-cyan-500/45 dark:bg-slate-900/92 dark:text-cyan-200 dark:hover:bg-slate-800 disabled:opacity-60"
            >
              {adviceLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-cyan-500" />
              ) : (
                <Sparkles className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
              )}
              <span>Ask Mechanic Otto (Gemini)</span>
            </button>

            <div className="rounded-xl border border-teal-400/60 bg-white/94 px-4 py-2 text-right shadow-xl dark:border-teal-500/40 dark:bg-slate-900/92">
              <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Available Funds
              </div>
              <div className="font-mono-num text-xl font-bold text-emerald-600 dark:text-emerald-300">
                ${snowBucks}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Dock Garage Cards & Paint Liveries */}
        <div className="mx-auto w-full max-w-5xl shrink-0 rounded-2xl border border-cyan-300/80 bg-white/95 p-4 shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900/94 md:p-5">
          {advice && (
            <div className="mb-3 rounded-xl border border-cyan-400/50 bg-cyan-50 px-4 py-2.5 text-xs dark:bg-cyan-950/40">
              <div className="font-display font-bold text-cyan-800 dark:text-cyan-300">
                Mechanic Otto recommends: {advice.title}
              </div>
              <p className="mt-0.5 text-slate-700 dark:text-slate-200">{advice.reasoning}</p>
            </div>
          )}

          {adviceError && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-rose-400/50 bg-rose-50 px-4 py-2 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>{adviceError}</span>
              </div>
              <button
                type="button"
                disabled={adviceLoading}
                onClick={() => void handleAskOtto()}
                className="shrink-0 rounded bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold hover:bg-rose-500/35"
              >
                Retry
              </button>
            </div>
          )}

          {/* 5 Mechanical Upgrades */}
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
                      ? 'border-cyan-500 bg-cyan-50/90 dark:border-cyan-400 dark:bg-cyan-950/35'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700/80 dark:bg-slate-800/85'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                        {def.name}
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-amber-600 dark:text-amber-300">
                        Lv.{level}/{def.maxLevel}
                      </span>
                    </div>

                    <div className="mt-1.5 flex gap-1">
                      {Array.from({ length: def.maxLevel }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-1.5 flex-1 rounded-sm ${
                            idx < level
                              ? 'bg-gradient-to-r from-teal-400 to-amber-400'
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>

                    <p className="mt-2 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                      {def.tagline}
                    </p>
                  </div>

                  <div className="mt-3">
                    <div className="mb-1.5 font-mono-num text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                      {def.statLabel(level)}
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(def.key)}
                      className={`w-full rounded-lg px-2.5 py-1.5 font-mono-num text-xs font-bold whitespace-nowrap transition-colors ${
                        isMax
                          ? 'cursor-default bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : canAfford
                            ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 hover:brightness-105'
                            : 'cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {isMax ? 'MAXED' : `Upgrade · $${cost}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Paint Livery Showcase (Unlocked via Mystery Crates) */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                <Palette className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                <span>Metallic Clearcoat Liveries (Unlocked via Mystery Crates)</span>
              </div>
              <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                {unlockedPaints.length}/{PAINT_LIVERIES.length} Unlocked
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PAINT_LIVERIES.map((paint) => {
                const isUnlocked = unlockedPaints.includes(paint.id);
                const isEquipped = selectedPaint === paint.id;
                const unlockLv = PAINT_HINT_LEVEL[paint.id];

                return (
                  <button
                    key={paint.id}
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => onSelectPaint(paint.id)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                      isEquipped
                        ? 'border-cyan-500 bg-cyan-500/15 text-slate-900 shadow-sm dark:border-cyan-400 dark:text-slate-50'
                        : isUnlocked
                          ? 'border-slate-300 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                          : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-white shadow-sm dark:border-slate-700"
                      style={{ backgroundColor: paint.bodyHex }}
                    />
                    <span>{paint.name}</span>
                    {isEquipped ? (
                      <Check className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                    ) : !isUnlocked && unlockLv ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] opacity-80">
                        <Lock className="h-2.5 w-2.5" />
                        Lv.{unlockLv}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onReturnTitle}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Title Menu</span>
              </button>

              {isPausedShift && onBackToPause && (
                <button
                  type="button"
                  onClick={onBackToPause}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
                >
                  <span>Pause Menu</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400 px-5 py-2.5 font-display text-sm font-bold whitespace-nowrap text-slate-950 shadow-lg hover:brightness-105"
            >
              {isPausedShift ? (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Resume Shift</span>
                </>
              ) : (
                <>
                  <span>
                    {canStartNextStage
                      ? `Launch Lv.${nextStageIndex + 1}: ${nextStageName}`
                      : `Replay Lv.${nextStageIndex + 1}: ${nextStageName}`}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
