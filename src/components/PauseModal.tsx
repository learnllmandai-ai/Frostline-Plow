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
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-950/60 p-4 pb-20">
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="text-center">
          <div className="text-xs font-bold tracking-widest text-amber-400 uppercase">
            Shift Paused
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-50">{stageName}</h2>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Resume Shift</span>
          </button>

          <button
            type="button"
            onClick={onOpenGarage}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-amber-400/70"
          >
            <Wrench className="h-4 w-4 text-amber-400" />
            <span>Garage Upgrades</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-slate-500"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart Sector</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-slate-500"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span>{muted ? 'Unmute Synth & SFX' : 'Mute Synth & SFX'}</span>
          </button>

          <button
            type="button"
            onClick={onQuitToTitle}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-2.5 text-xs font-semibold text-slate-400 hover:text-slate-200"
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
