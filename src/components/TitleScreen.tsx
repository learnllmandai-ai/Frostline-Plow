import React from 'react';
import { Volume2, VolumeX, Wrench, Play, Snowflake, ChevronDown, LogOut, UserCheck } from 'lucide-react';
import { DriverProfile } from '../game/auth';
import { STAGES } from '../game/stages';
import { HudSnapshot, SaveData, StageConfig } from '../game/types';
import { GeminiStudioPanel } from './GeminiStudioPanel';

interface TitleScreenProps {
  save: SaveData;
  hud: HudSnapshot;
  driver: DriverProfile | null;
  selectedStage: number;
  onSelectStage: (idx: number) => void;
  onStartShift: () => void;
  onOpenGarage: () => void;
  onOpenOnboarding: () => void;
  onSignOut: () => void;
  onToggleMute: () => void;
  onLaunchCustomStage: (stage: StageConfig) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  hud,
  driver,
  selectedStage,
  onSelectStage,
  onStartShift,
  onOpenGarage,
  onOpenOnboarding,
  onSignOut,
  onToggleMute,
  onLaunchCustomStage,
}) => {
  return (
    <div className="cozy-scrollbar fixed inset-0 z-20 overflow-y-scroll">
      {/* First Screen: Live 3D Isometric Village + Title Lockup + Instructions Bar */}
      <div className="pointer-events-none flex min-h-screen flex-col justify-between p-6 md:p-10">
        {/* Top Bar: Driver Profile, Bank & Audio Toggle */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg border border-slate-700/90 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-sky-100 shadow-lg">
            <Snowflake className="h-4 w-4 text-amber-400" />
            <span>Alpine Snow Removal Division</span>
            {save.snowBucks > 0 && (
              <span className="ml-2 rounded bg-amber-500/20 px-2 py-0.5 font-mono-num text-amber-300">
                ${save.snowBucks}
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {driver ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-slate-700/90 bg-slate-900/90 px-3 py-1.5 text-xs shadow-lg">
                {driver.photoURL ? (
                  <img
                    src={driver.photoURL}
                    alt={driver.displayName}
                    className="h-6 w-6 rounded-full border border-amber-400 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <UserCheck className="h-4 w-4 text-emerald-400" />
                )}
                <span className="font-semibold text-slate-100">{driver.displayName}</span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="ml-1 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/90 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-amber-300 shadow-lg transition-colors hover:border-amber-400"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Driver Sign-In</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/90 bg-slate-900/90 text-slate-200 shadow-lg transition-colors hover:border-amber-400/70 hover:text-amber-300"
              aria-label={save.muted ? 'Unmute audio' : 'Mute audio'}
              title={save.muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
            >
              {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Center-Left Calm Negative Space Hero Lockup */}
        <div className="my-auto max-w-xl py-4">
          <div className="pointer-events-auto rounded-2xl border border-slate-700/80 bg-slate-900/88 p-6 shadow-2xl md:p-8">
            {/* Bespoke Inline SVG Title Lockup */}
            <div className="mb-5 flex items-center gap-4">
              <svg
                viewBox="0 0 64 64"
                className="h-14 w-14 shrink-0"
                aria-hidden="true"
              >
                <rect x="4" y="4" width="56" height="56" rx="14" fill="#1e293b" stroke="#f59e0b" strokeWidth="2.5" />
                <polygon points="44,14 53,28 35,28" fill="#34d399" opacity="0.85" />
                <polygon points="44,21 55,36 33,36" fill="#10b981" opacity="0.85" />
                <path
                  d="M12 36 L28 28 L42 36 L38 46 L28 41 L16 46 Z"
                  fill="#f59e0b"
                  stroke="#fef3c7"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 50 Q28 45 48 50"
                  fill="none"
                  stroke="#e0f2fe"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>

              <div>
                <div className="text-xs font-semibold tracking-widest text-amber-400 uppercase">
                  Cozy 3D Isometric Plowing
                </div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-slate-50 md:text-4xl">
                  FROSTLINE PLOW
                </h1>
              </div>
            </div>

            <p className="mb-5 text-sm leading-relaxed text-slate-300">
              Carve crisp cobblestone paths through alpine snowdrifts, chain combo streaks across
              cozy cabin driveways, and upgrade your rig at warm village garage stops.
            </p>

            {/* Sector Selection */}
            <div className="mb-5">
              <div className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Select Village Sector
              </div>
              <div className="grid grid-cols-2 gap-2">
                {STAGES.map((stage, idx) => {
                  const unlocked = idx <= save.unlockedStageIndex;
                  const active = selectedStage === idx;
                  const rec = save.stageRecords[stage.id];
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectStage(idx)}
                      className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/18 text-amber-100'
                          : unlocked
                            ? 'border-slate-700 bg-slate-800/85 text-slate-200 hover:border-slate-500'
                            : 'cursor-not-allowed border-slate-800 bg-slate-900/50 text-slate-500'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between text-xs font-semibold">
                        <span>0{idx + 1}. {stage.name}</span>
                        {rec && (
                          <span className="font-mono-num text-[11px] text-amber-400">
                            {'★'.repeat(rec.stars)}
                          </span>
                        )}
                      </div>
                      <span className="mt-0.5 text-[11px] text-slate-400">
                        {unlocked ? `Target ${stage.targetClearPct}%` : 'Clear previous sector'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartShift}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 font-display text-base font-bold text-slate-950 shadow-lg transition-transform hover:bg-amber-400 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Start Shift</span>
              </button>

              <button
                type="button"
                onClick={onOpenGarage}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-amber-400/70 hover:text-amber-200"
              >
                <Wrench className="h-4 w-4 text-amber-400" />
                <span>Garage</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Instructions Bar + Scroll Indicator */}
        <div className="flex flex-col items-center gap-2">
          <div className="pointer-events-auto rounded-full border border-slate-700/90 bg-slate-900/92 px-6 py-3 text-center text-[13px] font-medium tracking-wide text-slate-200 shadow-lg md:text-sm">
            Use <span className="font-semibold text-amber-300">WASD / Arrow Keys</span> to drive ·{' '}
            <span className="font-semibold text-amber-300">Space</span> to drift for boost bursts ·{' '}
            <span className="font-semibold text-amber-300">Shift</span> for turbo ·{' '}
            <span className="font-semibold text-amber-300">T</span> to cycle time of day ·{' '}
            <span className="font-semibold text-amber-300">M</span> to mute ·{' '}
            <span className="font-semibold text-amber-300">Esc</span> to pause
          </div>
          <div className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 drop-shadow">
            <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
            <span>Scroll down for Gemini Alpine Radio &amp; Custom 3D Sector Builder</span>
          </div>
        </div>
      </div>

      {/* Scrollable Below-the-Fold Gemini Dispatch & Storm Architect Section */}
      <div className="mx-auto max-w-5xl px-6 pb-20 pt-2 md:px-10">
        <GeminiStudioPanel hud={hud} onLaunchCustomStage={onLaunchCustomStage} />
      </div>
    </div>
  );
};
