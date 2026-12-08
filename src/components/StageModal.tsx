import React from 'react';
import { Wrench, RotateCcw, ArrowRight } from 'lucide-react';
import { StageResult } from '../game/types';

interface StageModalProps {
  result: StageResult;
  onOpenGarage: () => void;
  onNextStage: () => void;
  onReplay: () => void;
}

export const StageModal: React.FC<StageModalProps> = ({
  result,
  onOpenGarage,
  onNextStage,
  onReplay,
}) => {
  return (
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-950/60 p-4 pb-20">
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="text-center">
          <div className="text-xs font-bold tracking-widest text-emerald-400 uppercase">
            {result.isFinalStage ? 'Alpine Summit Cleared!' : 'Sector Shift Complete'}
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-50">
            {result.stageName}
          </h2>

          {/* Star Rating */}
          <div className="mt-3 flex justify-center gap-2 text-2xl">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={n <= result.stars ? 'text-amber-400' : 'text-slate-700'}
              >
                ★
              </span>
            ))}
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mt-5 space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-400">Road Cleared</span>
            <span className="font-mono-num font-bold text-slate-100">{result.clearedPct}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Shift Time</span>
            <span className="font-mono-num font-bold text-slate-100">{result.elapsedSec}s</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Shift Score</span>
            <span className="font-mono-num font-bold text-amber-300">
              {result.shiftScore.toLocaleString()}
            </span>
          </div>
          <div className="my-2 border-t border-slate-800" />
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Plow Pay + Sector Stipend</span>
            <span className="font-mono-num text-emerald-300">+${result.baseEarnings}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Combo Streak Bonus</span>
            <span className="font-mono-num text-emerald-300">+${result.comboBonus}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Speed Bonus</span>
            <span className="font-mono-num text-emerald-300">+${result.timeBonus}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-slate-800 pt-2 text-base font-bold">
            <span className="text-slate-200">Total Earned</span>
            <span className="font-mono-num text-emerald-400">+${result.totalEarned}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onOpenGarage}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-display text-sm font-bold text-slate-950 shadow-lg hover:bg-amber-400"
          >
            <Wrench className="h-4 w-4" />
            <span>Visit Garage Upgrade Stop</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-slate-500"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay Sector</span>
            </button>

            <button
              type="button"
              onClick={onNextStage}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-100 hover:border-amber-400/70"
            >
              <span>{result.isFinalStage ? 'Loop Sector 1' : 'Next Sector'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
