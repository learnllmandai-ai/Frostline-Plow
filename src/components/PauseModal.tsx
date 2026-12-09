import React from 'react';
import { Play, RotateCcw, Wrench, Home, Volume2, VolumeX, Clock } from 'lucide-react';
import { formatCountdownMmSs } from '../game/persistence';

interface PauseModalProps {
  stageName: string;
  muted: boolean;
  levelExpired?: boolean;
  apprehended?: boolean;
  levelRemainingSec?: number;
  faresCompleted?: number;
  faresTarget?: number;
  onResume: () => void;
  onRestart: () => void;
  onOpenGarage: () => void;
  onToggleMute: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  stageName,
  muted,
  levelExpired = false,
  apprehended = false,
  levelRemainingSec,
  faresCompleted,
  faresTarget,
  onResume,
  onRestart,
  onOpenGarage,
  onToggleMute,
  onQuitToTitle,
}) => {
  const lockedOut = levelExpired || apprehended;

  return (
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-900/45 p-4 pb-20 dark:bg-slate-950/65">
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full max-w-sm rounded-2xl border border-cyan-300/80 bg-white/96 p-6 shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900/96">
          <div className="text-center">
            <div
              className={`text-xs font-bold tracking-wider uppercase ${
                lockedOut
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-teal-700 dark:text-teal-300'
              }`}
            >
              {apprehended
                ? 'Apprehended · Busted by Vice PD'
                : levelExpired
                  ? '5:00 Shift Timer Expired (0:00)'
                  : 'Dispatch Shift Paused'}
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {stageName}
            </h2>
            {apprehended ? (
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                A pursuing police cruiser intercepted your bus after a pedestrian collision
                {faresCompleted !== undefined && faresTarget !== undefined
                  ? ` (${faresCompleted}/${faresTarget} fares)`
                  : ''}
                . Restart the district to get back on the route!
              </p>
            ) : levelExpired ? (
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                The 5-minute shift timer ran out before completing all passenger fares
                {faresCompleted !== undefined && faresTarget !== undefined
                  ? ` (${faresCompleted}/${faresTarget} fares)`
                  : ''}
                . Restart the district to try again!
              </p>
            ) : levelRemainingSec !== undefined ? (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800 dark:text-cyan-200">
                <Clock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                <span>Shift Time Left:</span>
                <span className="font-mono-num font-bold">
                  {formatCountdownMmSs(levelRemainingSec)}
                </span>
                {faresCompleted !== undefined && faresTarget !== undefined && (
                  <>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <span className="font-mono-num font-bold text-amber-600 dark:text-amber-300">
                      {faresCompleted}/{faresTarget} Fares
                    </span>
                  </>
                )}
              </div>
            ) : null}
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {!lockedOut && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-5 py-3 font-display text-sm font-bold whitespace-nowrap shrink-0 text-slate-950 shadow hover:brightness-105"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume Shift</span>
              </button>
            )}

            {!lockedOut && (
              <button
                type="button"
                onClick={onOpenGarage}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-400/70"
              >
                <Wrench className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                <span>Bus Depot &amp; Paints</span>
              </button>
            )}

            <button
              type="button"
              onClick={onRestart}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 ${
                lockedOut
                  ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 font-display font-bold text-slate-950 shadow hover:brightness-105'
                  : 'border border-slate-300 bg-slate-100 text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart District</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span>{muted ? 'Unmute Radio & SFX' : 'Mute Radio & SFX'}</span>
            </button>

            <button
              type="button"
              onClick={onQuitToTitle}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:text-slate-200"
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
