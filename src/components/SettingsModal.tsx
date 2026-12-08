import React, { useState } from 'react';
import {
  X,
  Settings,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  UserCheck,
  LogOut,
  Trash2,
  Coins,
} from 'lucide-react';
import { DriverProfile } from '../game/auth';
import { STAGES } from '../game/stages';
import { SaveData, TimePhaseLabel } from '../game/types';

interface SettingsModalProps {
  save: SaveData;
  driver: DriverProfile | null;
  timePhase: TimePhaseLabel;
  onClose: () => void;
  onToggleMute: () => void;
  onCycleTime: () => void;
  onOpenOnboarding: () => void;
  onSignOut: () => Promise<void>;
  onResetSave: () => void;
}

function PhaseIcon({ phase }: { phase: TimePhaseLabel }) {
  if (phase === 'Dawn') return <Sunrise className="h-4 w-4 text-amber-300" />;
  if (phase === 'Alpine Noon') return <Sun className="h-4 w-4 text-yellow-300" />;
  if (phase === 'Golden Dusk') return <Sunset className="h-4 w-4 text-orange-400" />;
  return <Moon className="h-4 w-4 text-sky-300" />;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  save,
  driver,
  timePhase,
  onClose,
  onToggleMute,
  onCycleTime,
  onOpenOnboarding,
  onSignOut,
  onResetSave,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 md:p-6">
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-amber-400" />
            <div>
              <div className="text-[11px] font-bold tracking-widest text-amber-400 uppercase">
                Preferences
              </div>
              <h2 className="font-display text-xl font-bold text-slate-50">
                Frostline Settings
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:border-amber-400 hover:text-white"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="cozy-scrollbar flex-1 space-y-4 overflow-y-scroll p-6 text-sm text-slate-300">
          {/* Audio & Engine Sound */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-100">
                  Audio &amp; Engine Sound
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Controls lo-fi alpine synth, dynamic truck vroom engine, and snowplow effects.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors ${
                  save.muted
                    ? 'border-rose-500/40 bg-rose-950/40 text-rose-200 hover:border-rose-400'
                    : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200 hover:border-emerald-400'
                }`}
              >
                {save.muted ? (
                  <>
                    <VolumeX className="h-4 w-4" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" />
                    <span>Sound On</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Time of Day & Lighting */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-100">
                  Village Lighting &amp; Time
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Current phase: <strong className="text-amber-300">{timePhase}</strong> (Shortcut:{' '}
                  <span className="font-mono-num text-slate-200">T</span>)
                </p>
              </div>
              <button
                type="button"
                onClick={onCycleTime}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-100 transition-colors hover:border-amber-400 hover:text-amber-300"
              >
                <PhaseIcon phase={timePhase} />
                <span>Cycle Time</span>
              </button>
            </div>
          </section>

          {/* Driver Profile */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-100">Driver Profile</h3>
                <p className="mt-1 text-xs text-slate-400">
                  {driver
                    ? `Signed in as ${driver.displayName}${driver.email ? ` (${driver.email})` : ''}`
                    : 'Playing as Guest Driver'}
                </p>
              </div>

              {driver ? (
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-rose-400 hover:text-rose-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOnboarding();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 hover:border-amber-400"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Driver Sign-In</span>
                </button>
              )}
            </div>
          </section>

          {/* Saved Progress */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-emerald-400" />
                <h3 className="font-display text-base font-bold text-slate-100">
                  Saved Garage &amp; Progress
                </h3>
              </div>
              <div className="font-mono-num text-xs font-bold text-emerald-300">
                ${save.snowBucks} · {save.unlockedStageIndex + 1}/{STAGES.length} Sectors
              </div>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Your Snow Bucks, unlocked village sectors, and truck upgrades are saved automatically
              in this browser.
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-rose-500/60 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Reset Local Save</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-rose-300">
                    Erase all Snow Bucks &amp; upgrades?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetSave();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-800 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-amber-500 px-5 py-2 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
