import React from 'react';
import {
  Volume2,
  VolumeX,
  Wrench,
  Play,
  Snowflake,
  ChevronDown,
  LogOut,
  UserCheck,
  Gift,
  Lock,
  Target,
  AlertTriangle,
  Trophy,
  Clock,
} from 'lucide-react';
import { DriverProfile } from '../game/auth';
import { TOTAL_CAMPAIGN_LEVELS, formatCountdownMmSs } from '../game/persistence';
import { STAGES } from '../game/stages';
import { SaveData, StageConfig } from '../game/types';
import { CustomSectorBuilder } from './CustomSectorBuilder';

interface TitleScreenProps {
  save: SaveData;
  driver: DriverProfile | null;
  selectedStage: number;
  onSelectStage: (idx: number) => void;
  onStartShift: () => void;
  onOpenGarage: () => void;
  onOpenLeaderboard: (levelIdx?: number) => void;
  onOpenOnboarding: () => void;
  onSignOut: () => void;
  onToggleMute: () => void;
  onLaunchCustomStage: (stage: StageConfig) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  driver,
  selectedStage,
  onSelectStage,
  onStartShift,
  onOpenGarage,
  onOpenLeaderboard,
  onOpenOnboarding,
  onSignOut,
  onToggleMute,
  onLaunchCustomStage,
}) => {
  const activeStage = STAGES[selectedStage] ?? STAGES[0];
  const clearedCount = Object.keys(save.stageRecords).length;
  const campaignPct = Math.round((clearedCount / TOTAL_CAMPAIGN_LEVELS) * 100);
  const crateAlreadyClaimed = save.claimedCrateLevels.includes(activeStage.index + 1);

  return (
    <div className="cozy-scrollbar fixed inset-0 z-20 overflow-y-scroll">
      {/* First Screen: Live 3D Isometric Village + Aurora Title Lockup + Instructions Bar */}
      <div className="pointer-events-none flex min-h-screen flex-col justify-between p-5 md:p-8">
        {/* Top Bar: Division Badge, Snow Bucks, Driver Profile & Audio */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-xl border border-cyan-300/70 bg-white/92 px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-lg dark:border-cyan-500/35 dark:bg-slate-900/90 dark:text-cyan-100">
            <Snowflake className="h-4 w-4 text-teal-600 dark:text-teal-300" />
            <span>Alpine Snow Removal Division</span>
            <span className="rounded-md bg-gradient-to-r from-amber-400/25 to-orange-400/25 px-2 py-0.5 font-mono-num font-bold text-amber-800 dark:text-amber-300">
              ${save.snowBucks}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {driver ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-teal-400/60 bg-white/92 px-3 py-1.5 text-xs shadow-lg dark:border-teal-500/40 dark:bg-slate-900/90">
                {driver.photoURL ? (
                  <img
                    src={driver.photoURL}
                    alt={driver.displayName}
                    className="h-6 w-6 rounded-full border border-amber-400 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <UserCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                )}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {driver.displayName}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="ml-1 rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-300"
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-white/92 px-3 py-2 text-xs font-semibold whitespace-nowrap text-cyan-800 shadow-lg transition-colors hover:border-amber-400 dark:border-cyan-500/40 dark:bg-slate-900/90 dark:text-cyan-200"
              >
                <UserCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                <span>Driver Sign-In</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/70 bg-white/92 text-slate-700 shadow-lg transition-colors hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:text-amber-300"
              aria-label={save.muted ? 'Unmute audio' : 'Mute audio'}
              title={save.muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
            >
              {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Center-Left Hero Card with 25-Level Campaign Selector */}
        <div className="my-auto max-w-2xl py-4">
          <div className="pointer-events-auto rounded-2xl border border-cyan-300/80 bg-white/94 p-6 shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900/90 md:p-7">
            {/* Brand Lockup */}
            <div className="mb-4 flex items-center gap-4">
              <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden="true">
                <defs>
                  <linearGradient id="auroraLogoBg" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0f172a" />
                    <stop offset="100%" stopColor="#134e4a" />
                  </linearGradient>
                </defs>
                <rect
                  x="4"
                  y="4"
                  width="56"
                  height="56"
                  rx="14"
                  fill="url(#auroraLogoBg)"
                  stroke="#2dd4bf"
                  strokeWidth="2.5"
                />
                <polygon points="44,14 53,28 35,28" fill="#2dd4bf" opacity="0.9" />
                <polygon points="44,21 55,36 33,36" fill="#38bdf8" opacity="0.9" />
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
                <div className="bg-gradient-to-r from-teal-600 via-cyan-600 to-amber-600 bg-clip-text text-xs font-bold tracking-widest text-transparent uppercase dark:from-teal-300 dark:via-cyan-300 dark:to-amber-300">
                  25-Level Aurora Alpine Expedition
                </div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 md:text-4xl">
                  FROSTLINE PLOW
                </h1>
              </div>
            </div>

            {/* 25-Level Campaign Progress Header */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-bold tracking-wider text-slate-600 uppercase dark:text-slate-300">
                Select Campaign Level (1–{TOTAL_CAMPAIGN_LEVELS})
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="font-mono-num text-teal-700 dark:text-teal-300">
                  {clearedCount}/{TOTAL_CAMPAIGN_LEVELS} Cleared
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {driver ? '· Account Saved' : '· Guest (0–25)'}
                </span>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400"
                    style={{ width: `${Math.max(4, campaignPct)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Scrollable 25-Level Grid */}
            <div className="cozy-scrollbar mb-4 grid max-h-52 grid-cols-2 gap-2 overflow-y-scroll pr-1 sm:grid-cols-3">
              {STAGES.map((stage, idx) => {
                const unlocked = idx <= save.unlockedStageIndex;
                const active = selectedStage === idx;
                const rec = save.stageRecords[stage.id];
                const lvNum = idx + 1;
                const cratePending = unlocked && !save.claimedCrateLevels.includes(lvNum);
                const levelLabel = lvNum < 10 ? `0${lvNum}` : `${lvNum}`;

                return (
                  <button
                    key={stage.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectStage(idx)}
                    className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all ${
                      active
                        ? 'border-cyan-500 bg-gradient-to-br from-teal-500/15 via-cyan-500/15 to-amber-500/15 text-slate-900 shadow-sm dark:border-cyan-400 dark:from-teal-500/25 dark:via-cyan-500/20 dark:to-amber-500/20 dark:text-slate-50'
                        : unlocked
                          ? 'border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-400 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200'
                          : 'cursor-not-allowed border-slate-200/70 bg-slate-100/70 text-slate-400 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-600'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1 text-xs font-bold">
                      <span className="truncate">
                        Lv.{levelLabel} · {stage.name}
                      </span>
                      {!unlocked ? (
                        <Lock className="h-3 w-3 shrink-0 opacity-70" />
                      ) : rec ? (
                        <span className="shrink-0 font-mono-num text-[11px] text-amber-500 dark:text-amber-400">
                          {'★'.repeat(rec.stars)}
                        </span>
                      ) : cratePending ? (
                        <Gift className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-300" />
                      ) : null}
                    </div>
                    <div className="mt-0.5 flex w-full items-center justify-between text-[10px]">
                      <span className="text-slate-500 dark:text-slate-400">
                        {unlocked
                          ? `Goal ${stage.targetClearPct}% · ${formatCountdownMmSs(stage.timeLimitSec)}`
                          : `Clear Lv.${idx}`}
                      </span>
                      {stage.hasIcePatches && unlocked && (
                        <span className="font-semibold text-cyan-700 dark:text-cyan-300">
                          ICE
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Level Briefing Strip */}
            <div className="mb-4 rounded-xl border border-cyan-200 bg-gradient-to-r from-cyan-50 via-teal-50 to-amber-50 px-3.5 py-2.5 text-xs dark:border-cyan-500/30 dark:from-slate-950/80 dark:via-slate-900 dark:to-teal-950/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                  <Target className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                  <span>
                    Level {activeStage.index + 1} Goal: Clear {activeStage.targetClearPct}% of Snow
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
                  <Gift className="h-3.5 w-3.5" />
                  <span>
                    {crateAlreadyClaimed
                      ? 'Crate Claimed (+Replay Bucks)'
                      : activeStage.index === TOTAL_CAMPAIGN_LEVELS - 1
                        ? 'Grand Crate + Finale Feedback'
                        : 'Mystery Crate Surprise'}
                  </span>
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
                <span>{activeStage.subtitle}</span>
                <span className="inline-flex items-center gap-1 font-mono-num font-semibold text-teal-700 dark:text-teal-300">
                  <Clock className="h-3 w-3" />
                  Level Timer {formatCountdownMmSs(activeStage.timeLimitSec)}
                </span>
                {activeStage.hasIcePatches && (
                  <span className="inline-flex items-center gap-1 font-semibold text-cyan-700 dark:text-cyan-300">
                    <AlertTriangle className="h-3 w-3" />
                    Black Ice Traction Hazard
                  </span>
                )}
              </div>
            </div>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartShift}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 px-6 py-3 font-display text-base font-bold whitespace-nowrap text-slate-950 shadow-lg transition-transform hover:brightness-105 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Start Level {activeStage.index + 1}</span>
              </button>

              <button
                type="button"
                onClick={onOpenGarage}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-300 bg-white px-4 py-3 text-sm font-semibold whitespace-nowrap text-slate-800 shadow-sm transition-colors hover:border-amber-400 dark:border-cyan-500/40 dark:bg-slate-800 dark:text-slate-100 dark:hover:text-amber-200"
              >
                <Wrench className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                <span>Garage &amp; Paints</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenLeaderboard(selectedStage)}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-3 text-sm font-semibold whitespace-nowrap text-slate-800 shadow-sm transition-colors hover:border-amber-400 dark:border-amber-500/40 dark:bg-slate-800 dark:text-amber-200 dark:hover:border-amber-400"
              >
                <Trophy className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                <span>Rankings ({save.region})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Circle/Pill Instructions Bar + Scroll Indicator */}
        <div className="flex flex-col items-center gap-2">
          <div className="pointer-events-auto rounded-full border border-cyan-300/80 bg-white/94 px-7 py-3.5 text-center text-sm font-medium tracking-wide text-slate-800 shadow-xl dark:border-cyan-500/40 dark:bg-slate-900/92 dark:text-slate-200">
            Use <span className="font-bold text-amber-600 dark:text-amber-300">WASD / Arrow Keys</span> to drive ·{' '}
            <span className="font-bold text-teal-700 dark:text-teal-300">Space</span> to drift for boost bursts ·{' '}
            <span className="font-bold text-cyan-700 dark:text-cyan-300">Shift</span> for turbo ·{' '}
            <span className="font-bold text-teal-700 dark:text-teal-300">C</span> to switch views ·{' '}
            <span className="font-bold text-amber-600 dark:text-amber-300">T</span> to cycle time ·{' '}
            <span className="font-bold text-teal-700 dark:text-teal-300">M</span> to mute ·{' '}
            <span className="font-bold text-cyan-700 dark:text-cyan-300">Esc</span> to pause
          </div>
          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-900 drop-shadow dark:text-slate-200">
            <ChevronDown className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
            <span>Scroll down for Custom 3D Sector Builder</span>
          </div>
        </div>
      </div>

      {/* Scrollable Below-the-Fold Non-AI Custom 3D Sector Builder */}
      <div className="mx-auto max-w-5xl px-6 pb-20 pt-2 md:px-10">
        <CustomSectorBuilder onLaunchCustomStage={onLaunchCustomStage} />
      </div>
    </div>
  );
};
