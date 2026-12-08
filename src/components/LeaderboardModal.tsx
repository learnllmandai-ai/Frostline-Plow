import React, { useCallback, useEffect, useState } from 'react';
import {
  X,
  Trophy,
  Globe,
  MapPin,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Loader2,
  UserCheck,
  Clock,
  Medal,
} from 'lucide-react';
import { DriverProfile } from '../game/auth';
import { fetchLevelLeaderboard, formatClearTime } from '../game/leaderboard';
import {
  getPaintLivery,
  LEADERBOARD_REGIONS,
  TOTAL_CAMPAIGN_LEVELS,
} from '../game/persistence';
import { STAGES } from '../game/stages';
import {
  LeaderboardEntryRecord,
  LeaderboardRegion,
  LeaderboardScope,
} from '../game/types';

interface LeaderboardModalProps {
  initialLevelIndex: number;
  initialScope?: LeaderboardScope;
  playerRegion: LeaderboardRegion;
  driver: DriverProfile | null;
  highlightEntryId?: string | null;
  onSelectRegion: (region: LeaderboardRegion) => void;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  initialLevelIndex,
  initialScope = 'GLOBAL',
  playerRegion,
  driver,
  highlightEntryId,
  onSelectRegion,
  onClose,
}) => {
  const [levelIndex, setLevelIndex] = useState<number>(
    Math.max(0, Math.min(STAGES.length - 1, initialLevelIndex)),
  );
  const [scope, setScope] = useState<LeaderboardScope>(initialScope);
  const [entries, setEntries] = useState<LeaderboardEntryRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const activeStage = STAGES[levelIndex] ?? STAGES[0];
  const signedInEntryId =
    driver && driver.emailVerified ? `u_${driver.uid}` : highlightEntryId ?? null;

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchLevelLeaderboard(levelIndex, scope);
      setEntries(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load rankings right now.',
      );
    } finally {
      setLoading(false);
    }
  }, [levelIndex, scope]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const activeRegionLabel =
    scope === 'GLOBAL'
      ? 'Global Top 10'
      : `${LEADERBOARD_REGIONS.find((r) => r.id === scope)?.label ?? scope} Top 10`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 dark:bg-slate-950/75 md:p-6">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-cyan-300/80 bg-white shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-widest text-teal-700 uppercase dark:text-teal-300">
                Global &amp; Regional Speedruns
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                Top 10 Alpine Rankings
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-100 text-slate-600 hover:border-cyan-500 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
            aria-label="Close leaderboard"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Level Selector & Scope Controls */}
        <div className="space-y-3 border-b border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/60">
          {/* Level Stepper + Dropdown */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-1 items-center gap-1.5">
              <button
                type="button"
                disabled={levelIndex <= 0}
                onClick={() => setLevelIndex((prev) => Math.max(0, prev - 1))}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:border-cyan-500 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                aria-label="Previous level"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <select
                value={levelIndex}
                onChange={(e) => setLevelIndex(Number(e.target.value))}
                aria-label="Select campaign level"
                className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {STAGES.map((stage, idx) => (
                  <option key={stage.id} value={idx}>
                    Lv.{idx + 1 < 10 ? `0${idx + 1}` : idx + 1} — {stage.name} ({stage.targetClearPct}% goal)
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={levelIndex >= TOTAL_CAMPAIGN_LEVELS - 1}
                onClick={() =>
                  setLevelIndex((prev) => Math.min(TOTAL_CAMPAIGN_LEVELS - 1, prev + 1))
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:border-cyan-500 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                aria-label="Next level"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void loadBoard()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold whitespace-nowrap text-slate-700 hover:border-cyan-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-500" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
              )}
              <span>Refresh</span>
            </button>
          </div>

          {/* Scope Tabs: Global + 5 Regions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setScope('GLOBAL')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                  scope === 'GLOBAL'
                    ? 'bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950 shadow-sm'
                    : 'border border-slate-300 bg-white text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Global</span>
              </button>

              {LEADERBOARD_REGIONS.map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setScope(reg.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    scope === reg.id
                      ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-sm'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span>{reg.shortLabel}</span>
                  {reg.id === playerRegion && (
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-500" title="Your Region" />
                  )}
                </button>
              ))}
            </div>

            {/* My Region Selector */}
            <div className="flex items-center gap-1.5 text-xs">
              <MapPin className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
              <span className="font-semibold text-slate-600 dark:text-slate-400">My Region:</span>
              <select
                value={playerRegion}
                onChange={(e) => {
                  const nextRegion = e.target.value as LeaderboardRegion;
                  onSelectRegion(nextRegion);
                }}
                aria-label="My competing region"
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-800 focus:border-amber-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {LEADERBOARD_REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.shortLabel} — {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Scrollable Rankings List */}
        <div className="cozy-scrollbar flex-1 overflow-y-scroll p-6">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {activeRegionLabel} · {activeStage.name}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Ranked by fastest snow-clear time
            </span>
          </div>

          {error && (
            <div className="mb-3 rounded-xl border border-rose-400/50 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
              Unable to sync leaderboard right now. Please try refreshing.
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-teal-500" />
              <span>Loading Top 10 fastest clears...</span>
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center dark:border-slate-700 dark:bg-slate-950/50">
              <Trophy className="mx-auto h-8 w-8 text-amber-500/80" />
              <div className="mt-2 font-display text-base font-bold text-slate-800 dark:text-slate-100">
                No Recorded Times Yet
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Be the first snowplow driver to claim #1 on{' '}
                <span className="font-semibold text-teal-700 dark:text-teal-300">
                  {activeStage.name}
                </span>{' '}
                ({activeRegionLabel})!
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                const paint = getPaintLivery(entry.paintId);
                const isSelf = Boolean(signedInEntryId && entry.id === signedInEntryId);

                const rankBadgeCls =
                  rank === 1
                    ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow'
                    : rank === 2
                      ? 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-950 shadow-sm'
                      : rank === 3
                        ? 'bg-gradient-to-br from-orange-300 to-amber-700 text-white shadow-sm'
                        : 'border border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';

                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      isSelf
                        ? 'border-teal-500 bg-teal-50/90 dark:border-teal-400 dark:bg-teal-950/40'
                        : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono-num text-xs font-extrabold ${rankBadgeCls}`}
                      >
                        {rank <= 3 ? <Medal className="h-4 w-4" /> : `#${rank}`}
                      </div>

                      <div
                        className="h-4 w-4 shrink-0 rounded-full border border-white shadow-sm dark:border-slate-700"
                        style={{ backgroundColor: paint.bodyHex }}
                        title={`${paint.name} Rig`}
                      />

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                            {entry.driverName}
                          </span>
                          {entry.isSignedIn && (
                            <span
                              className="inline-flex shrink-0 items-center text-teal-600 dark:text-teal-300"
                              title="Verified Google Driver"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                            </span>
                          )}
                          {isSelf && (
                            <span className="shrink-0 rounded bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-bold text-teal-800 dark:text-teal-200">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-cyan-700 dark:text-cyan-300">
                            {entry.region}
                          </span>
                          <span>·</span>
                          <span className="font-mono-num text-amber-500 dark:text-amber-400">
                            {'★'.repeat(Math.max(1, Math.min(3, entry.stars)))}
                          </span>
                          <span>·</span>
                          <span className="font-mono-num">{entry.clearedPct}% cleared</span>
                          <span>·</span>
                          <span className="font-mono-num">
                            {entry.shiftScore.toLocaleString()} pts
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-cyan-300/70 bg-white px-2.5 py-1 font-mono-num text-xs font-extrabold text-slate-900 shadow-xs dark:border-cyan-500/35 dark:bg-slate-900 dark:text-cyan-200">
                      <Clock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                      <span>{formatClearTime(entry.clearTimeMs)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3.5 text-xs dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400">
            {driver
              ? `Signed in as ${driver.displayName} — personal bests update automatically.`
              : 'Guest personal bests upload per level; sign in to track one unified record.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400 px-5 py-2 font-display text-sm font-bold whitespace-nowrap text-slate-950 shadow hover:brightness-105"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
