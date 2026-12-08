import React from 'react';
import { Play, RotateCcw, Wrench, Home, Volume2, VolumeX, Clock } from 'lucide-react';
import { formatCountdownMmSs } from '../game/persistence';

interface PauseModalProps {
  stageName: string;
  muted: boolean;
  viewsExpired?: boolean;
  levelExpired?: boolean;
  levelRemainingSec?: number;
  clearedPct?: number;
  targetPct?: number;
  onResume: () => void;
  onRestart: () => void;
  onOpenGarage: () => void;
  onToggleMute: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  stageName,
  muted,
  viewsExpired = false,
  levelExpired = false,
  levelRemainingSec,
  clearedPct,
  targetPct,
  onResume,
  onRestart,
  onOpenGarage,
  onToggleMute,
  onQuitToTitle,
}) => {
  const lockedOut = viewsExpired || levelExpired;

  return (
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-900/45 p-4 pb-20 dark:bg-slate-950/65">
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full max-w-sm rounded-2xl border border-cyan-300/80 bg-white/96 p-6 shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900/96">
          <div className="text-center">
            <div
              className={`text-xs font-bold tracking-widest uppercase ${
                lockedOut
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-teal-700 dark:text-teal-300'
              }`}
            >
              {levelExpired
                ? 'Level Timer Expired (0:00)'
                : viewsExpired
                  ? 'All 5 View Timers Expired (5:00 Each)'
                  : 'Shift Paused'}
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {stageName}
            </h2>
            {levelExpired ? (
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                Time ran out before reaching the clearing goal
                {clearedPct !== undefined && targetPct !== undefined
                  ? ` (${clearedPct}% / ${targetPct}% cleared)`
                  : ''}
                . Restart the level to try again!
              </p>
            ) : viewsExpired ? (
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                Every camera view reached its 5-minute shift limit. Restart the level to reset all
                5 view timers.
              </p>
            ) : levelRemainingSec !== undefined ? (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-cyan-300/60 bg-cyan-50/70 px-2.5 py-1 text-xs font-semibold text-cyan-800 dark:border-cyan-500/30 dark:bg-slate-800 dark:text-cyan-200">
                <Clock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                <span>Level Time Left:</span>
                <span className="font-mono-num font-bold">
                  {formatCountdownMmSs(levelRemainingSec)}
                </span>
              </div>
            ) : null}
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {!lockedOut && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-5 py-3 font-display text-sm font-bold whitespace-nowrap text-slate-950 shadow hover:brightness-105"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume Shift</span>
              </button>
            )}

            {!lockedOut && (
              <button
                type="button"
                onClick={onOpenGarage}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-400/70"
              >
                <Wrench className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                <span>Garage &amp; Paints</span>
              </button>
            )}

            <button
              type="button"
              onClick={onRestart}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${
                lockedOut
                  ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 font-display font-bold text-slate-950 shadow hover:brightness-105'
                  : 'border border-slate-300 bg-slate-100 text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart Level</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span>{muted ? 'Unmute Synth & SFX' : 'Mute Synth & SFX'}</span>
            </button>

            <button
              type="button"
              onClick={onQuitToTitle}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Title Screen</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
