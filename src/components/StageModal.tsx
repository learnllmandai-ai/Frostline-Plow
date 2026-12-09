import React, { useEffect, useRef, useState } from 'react';
import {
  Wrench,
  RotateCcw,
  ArrowRight,
  Gift,
  Sparkles,
  Palette,
  Coins,
  Trophy,
  Globe,
  MapPin,
  Loader2,
} from 'lucide-react';
import { DriverProfile } from '../game/auth';
import { formatClearTime, submitLeaderboardRun } from '../game/leaderboard';
import { TOTAL_CAMPAIGN_LEVELS } from '../game/persistence';
import { LeaderboardRegion, PaintLiveryId, StageResult } from '../game/types';
import { Level25FeedbackForm } from './Level25FeedbackForm';

interface StageModalProps {
  result: StageResult;
  driver: DriverProfile | null;
  playerRegion: LeaderboardRegion;
  paintId: PaintLiveryId;
  isNewPersonalBest: boolean;
  onOpenGarage: () => void;
  onOpenLeaderboard: (levelIdx: number) => void;
  onEntrySubmitted?: (entryId: string) => void;
  onNextStage: () => void;
  onReplay: () => void;
}

export const StageModal: React.FC<StageModalProps> = ({
  result,
  driver,
  playerRegion,
  paintId,
  isNewPersonalBest,
  onOpenGarage,
  onOpenLeaderboard,
  onEntrySubmitted,
  onNextStage,
  onReplay,
}) => {
  const [crateOpened, setCrateOpened] = useState(false);
  const [rankLoading, setRankLoading] = useState(false);
  const [globalRank, setGlobalRank] = useState<number | null>(null);
  const [regionalRank, setRegionalRank] = useState<number | null>(null);
  const [syncError, setSyncError] = useState(false);
  const submittedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    setCrateOpened(false);
  }, [result.stageId, result.elapsedSec, result.shiftScore]);

  useEffect(() => {
    if (result.isCustom) return;
    const runKey = `${result.stageId}_${result.clearTimeMs}_${result.shiftScore}`;
    if (submittedKeyRef.current === runKey) return;
    submittedKeyRef.current = runKey;

    let cancelled = false;
    setRankLoading(true);
    setSyncError(false);

    void submitLeaderboardRun({
      stageIndex: result.stageIndex,
      stageName: result.stageName,
      region: playerRegion,
      driverName: driver?.displayName || 'Guest Driver',
      clearTimeMs: result.clearTimeMs,
      shiftScore: result.shiftScore,
      clearedPct: result.clearedPct,
      stars: result.stars,
      paintId,
      isGuestPersonalBest: isNewPersonalBest,
    })
      .then((res) => {
        if (cancelled) return;
        setGlobalRank(res.globalRank);
        setRegionalRank(res.regionalRank);
        if (res.submittedEntryId) {
          onEntrySubmitted?.(res.submittedEntryId);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSyncError(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setRankLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    driver,
    isNewPersonalBest,
    onEntrySubmitted,
    paintId,
    playerRegion,
    result.clearedPct,
    result.clearTimeMs,
    result.isCustom,
    result.shiftScore,
    result.stageId,
    result.stageIndex,
    result.stageName,
    result.stars,
  ]);

  const crate = result.crateReward;

  return (
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-900/45 p-4 pb-20 dark:bg-slate-950/65">
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-cyan-300/80 bg-white/96 p-6 shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900/96">
          <div className="text-center">
            <div className="text-xs font-bold tracking-widest text-teal-700 uppercase dark:text-teal-300">
              {result.isFinalStage
                ? `District ${TOTAL_CAMPAIGN_LEVELS}/${TOTAL_CAMPAIGN_LEVELS} — Vice Cab Legend!`
                : result.isCustom
                  ? 'Custom District Complete'
                  : `District ${result.stageIndex + 1} / ${TOTAL_CAMPAIGN_LEVELS} Cleared!`}
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {result.stageName}
            </h2>

            {/* Star Rating */}
            <div className="mt-2.5 flex justify-center gap-2 text-2xl">
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={
                    n <= result.stars ? 'text-amber-500 dark:text-amber-400' : 'text-slate-300 dark:text-slate-700'
                  }
                >
                  ★
                </span>
              ))}
            </div>
          </div>

          {/* Interactive Mystery Crate Surprise */}
          {crate && (
            <div className="mt-4">
              {!crateOpened ? (
                <button
                  type="button"
                  onClick={() => setCrateOpened(true)}
                  className="group flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-teal-500/15 via-cyan-500/15 to-amber-500/20 p-4 text-left shadow-md transition-transform hover:scale-[1.01] dark:from-teal-500/20 dark:via-cyan-500/15 dark:to-amber-500/25"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 via-cyan-400 to-amber-400 text-slate-950 shadow">
                      <Gift className="h-6 w-6 transition-transform group-hover:rotate-6" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        District {crate.levelNumber} Dispatch Crate Ready
                      </div>
                      <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                        Tap to Open Your District Surprise!
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-xl bg-amber-500 px-3 py-1.5 font-display text-xs font-bold whitespace-nowrap text-slate-950 shadow">
                    Open Crate
                  </span>
                </button>
              ) : (
                <div className="rounded-2xl border border-teal-400/70 bg-gradient-to-br from-teal-50 via-cyan-50 to-amber-50 p-4 shadow-md dark:border-teal-400/45 dark:from-teal-950/50 dark:via-slate-900 dark:to-amber-950/35">
                  <div className="flex items-start gap-3">
                    {crate.kind === 'paint' && crate.paintHex ? (
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-white shadow-md dark:border-slate-700"
                        style={{ backgroundColor: crate.paintHex }}
                      >
                        <Palette className="h-5 w-5 text-slate-950 drop-shadow" />
                      </div>
                    ) : crate.kind === 'upgrade' ? (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 shadow">
                        <Wrench className="h-5 w-5" />
                      </div>
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-400 text-slate-950 shadow">
                        <Coins className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        <span>Surprise Unlocked</span>
                      </div>
                      <div className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                        {crate.title}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {crate.description}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span className="font-mono-num text-emerald-700 dark:text-emerald-300">
                          +${crate.bonusBucks} Bonus Vice Cash
                        </span>
                        {crate.paintName && (
                          <span className="text-cyan-800 dark:text-cyan-200">
                            · Equipped: {crate.paintName}
                          </span>
                        )}
                        {crate.upgradeName && (
                          <span className="text-amber-800 dark:text-amber-200">
                            · +1 Free {crate.upgradeName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Summary Stats */}
          <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Fares Delivered</span>
              <span className="font-mono-num font-bold text-slate-900 dark:text-slate-100">
                {result.faresCompleted}/{result.faresTarget}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">VIP Ride Rating</span>
              <span className="font-mono-num font-bold text-emerald-600 dark:text-emerald-300">
                {result.avgVipRatingPct}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Shift Time</span>
              <span className="font-mono-num font-bold text-slate-900 dark:text-slate-100">
                {formatClearTime(result.clearTimeMs)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Shift Score</span>
              <span
                className={`font-mono-num font-bold ${
                  result.shiftScore < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-amber-600 dark:text-amber-300'
                }`}
              >
                {result.shiftScore.toLocaleString()}
              </span>
            </div>
            <div className="my-2 border-t border-slate-200 dark:border-slate-800" />
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Meter Fares + District Stipend</span>
              <span className="font-mono-num text-teal-700 dark:text-teal-300">+${result.baseEarnings}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Fare Streak Bonus</span>
              <span className="font-mono-num text-teal-700 dark:text-teal-300">+${result.comboBonus}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Speed Tip Bonus</span>
              <span className="font-mono-num text-teal-700 dark:text-teal-300">+${result.timeBonus}</span>
            </div>
            {crate && (
              <div className="flex justify-between text-xs">
                <span className="text-amber-700 dark:text-amber-300">Mystery Crate Bonus</span>
                <span className="font-mono-num font-bold text-amber-600 dark:text-amber-300">
                  +${crate.bonusBucks}
                </span>
              </div>
            )}
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold dark:border-slate-800">
              <span className="text-slate-800 dark:text-slate-100">Total Earned</span>
              <span className="font-mono-num text-emerald-600 dark:text-emerald-400">
                +${result.totalEarned + (crate?.bonusBucks ?? 0)}
              </span>
            </div>
          </div>

          {/* Global & Regional Leaderboard Status Banner */}
          {!result.isCustom && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-300/70 bg-gradient-to-r from-cyan-50 via-teal-50 to-amber-50 px-3.5 py-2.5 text-xs dark:border-cyan-500/35 dark:from-slate-950/80 dark:via-slate-900 dark:to-amber-950/30">
              <div className="flex flex-wrap items-center gap-2">
                {rankLoading ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700 dark:text-teal-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Syncing Top 10 rankings...</span>
                  </span>
                ) : syncError ? (
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Rankings ready to view
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 font-bold text-cyan-800 dark:text-cyan-200">
                      <Globe className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                      <span>
                        {globalRank ? `#${globalRank} Global` : 'Global Synced'}
                      </span>
                    </span>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
                      <MapPin className="h-3.5 w-3.5 text-amber-500" />
                      <span>
                        {regionalRank
                          ? `#${regionalRank} ${playerRegion}`
                          : `${playerRegion} Synced`}
                      </span>
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenLeaderboard(result.stageIndex)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/80 bg-white px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 text-slate-900 shadow-xs hover:border-amber-500 dark:border-amber-400/50 dark:bg-slate-800 dark:text-amber-200"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                <span>View Top 10</span>
              </button>
            </div>
          )}

          {/* Built-in Level 25 Feedback Form saved to Firestore */}
          {result.isFinalStage && <Level25FeedbackForm driver={driver} />}

          {/* Actions */}
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onOpenGarage}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-5 py-3 font-display text-sm font-bold whitespace-nowrap shrink-0 text-slate-950 shadow-lg hover:brightness-105"
            >
              <Wrench className="h-4 w-4" />
              <span>Visit Garage &amp; Paint Shop</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay District</span>
              </button>

              <button
                type="button"
                onClick={onNextStage}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-400 to-cyan-400 px-4 py-2.5 text-xs font-bold whitespace-nowrap shrink-0 text-slate-950 shadow hover:brightness-105"
              >
                <span>
                  {result.isFinalStage
                    ? driver
                      ? 'Replay District 1'
                      : 'Restart Campaign (0/25)'
                    : `Next: District ${result.stageIndex + 2}`}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
