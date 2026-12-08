import React from 'react';
import { Play, RotateCcw, Wrench, Home, Volume2, VolumeX } from 'lucide-react';

interface PauseModalProps {
  stageName: string;
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onOpenGarage: () => void;
  onToggleMute: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  stageName,
  muted,
  onResume,
  onRestart,
  onOpenGarage,
  onToggleMute,
  onQuitToTitle,
}) => {
  return (
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-900/45 p-4 pb-20 dark:bg-slate-950/65">
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full max-w-sm rounded-2xl border border-cyan-300/80 bg-white/96 p-6 shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900/96">
          <div className="text-center">
            <div className="text-xs font-bold tracking-widest text-teal-700 uppercase dark:text-teal-300">
              Shift Paused
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {stageName}
            </h2>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-5 py-3 font-display text-sm font-bold whitespace-nowrap text-slate-950 shadow hover:brightness-105"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Resume Shift</span>
            </button>

            <button
              type="button"
              onClick={onOpenGarage}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-400/70"
            >
              <Wrench className="h-4 w-4 text-teal-600 dark:text-teal-300" />
              <span>Garage &amp; Paints</span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
