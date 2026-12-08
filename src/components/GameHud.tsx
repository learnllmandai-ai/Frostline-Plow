import React, { useState } from 'react';
import {
  Pause,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  Flame,
  ChevronDown,
  ChevronUp,
  Camera,
  Clock,
} from 'lucide-react';
import {
  CAMERA_VIEWS,
  CAMERA_VIEW_TIME_LIMIT_SEC,
  TOTAL_CAMPAIGN_LEVELS,
  formatCountdownMmSs,
} from '../game/persistence';
import { CameraViewMode, HudSnapshot, SpeedUnit, TimePhaseLabel } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  speedUnit: SpeedUnit;
  cameraView: CameraViewMode;
  onToggleMute: () => void;
  onPause: () => void;
  onCycleTime: () => void;
  onSelectCameraView: (view: CameraViewMode) => void;
  onCycleCameraView: () => void;
}

function PhaseIcon({ phase }: { phase: TimePhaseLabel }) {
  if (phase === 'Dawn') return <Sunrise className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />;
  if (phase === 'Alpine Noon') return <Sun className="h-3.5 w-3.5 text-amber-500 dark:text-yellow-300" />;
  if (phase === 'Golden Dusk') return <Sunset className="h-3.5 w-3.5 text-orange-500 dark:text-orange-400" />;
  return <Moon className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  speedUnit,
  cameraView,
  onToggleMute,
  onPause,
  onCycleTime,
  onSelectCameraView,
  onCycleCameraView,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const progressRatio = Math.min(1, hud.clearedPct / Math.max(1, hud.targetPct));
  const displaySpeed =
    speedUnit === 'mph' ? Math.round(hud.speedKmh * 0.621371) : hud.speedKmh;
  const activeViewMeta =
    CAMERA_VIEWS.find((v) => v.id === cameraView) ?? CAMERA_VIEWS[0];
  const activeRemainingSec =
    hud.cameraViewRemainingSec?.[cameraView] ?? CAMERA_VIEW_TIME_LIMIT_SEC;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 md:p-5">
      {/* Floating World-Projected Callouts */}
      {hud.callouts.map((c) => {
        const opacity = Math.max(0, 1 - c.age / 1.35);
        return (
          <div
            key={c.id}
            className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 text-center"
            style={{
              left: `${c.screenX}px`,
              top: `${c.screenY}px`,
              opacity,
            }}
          >
            <div
              className="font-display text-sm font-bold tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] md:text-base"
              style={{ color: c.color }}
            >
              {c.text}
            </div>
            {c.subtext && (
              <div className="font-mono-num text-[11px] font-semibold text-slate-100 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                {c.subtext}
              </div>
            )}
          </div>
        );
      })}

      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Level Progress Goal & Dynamic Time/Weather */}
        <div className="pointer-events-auto flex flex-col gap-2">
          <div className="min-w-[245px] rounded-xl border border-cyan-300/80 bg-white/92 px-3.5 py-2.5 shadow-lg dark:border-cyan-500/40 dark:bg-slate-900/92">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold tracking-wider text-teal-700 uppercase dark:text-teal-300">
                  Level {hud.stageIndex + 1}/{TOTAL_CAMPAIGN_LEVELS}
                </div>
                <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                  {hud.stageName}
                </span>
              </div>
              <span className="font-mono-num text-xs font-bold text-amber-600 dark:text-amber-300">
                {hud.clearedPct}% / {hud.targetPct}%
              </span>
            </div>

            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400 transition-all duration-150"
                style={{ width: `${Math.round(progressRatio * 100)}%` }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-3 text-[11px] text-slate-600 dark:text-slate-300">
              <span>
                Driveways:{' '}
                <strong className="font-mono-num text-teal-700 dark:text-teal-300">
                  {hud.drivewaysCleared}/{hud.drivewaysTotal}
                </strong>
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono-num font-bold ${
                  hud.levelRemainingSec <= 15
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : hud.levelRemainingSec <= 30
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-cyan-500/10 text-cyan-800 dark:text-cyan-200'
                }`}
                title={`Level shift timer (${formatCountdownMmSs(hud.levelTimeLimitSec)} total)`}
              >
                <Clock className="h-3 w-3" />
                <span>{formatCountdownMmSs(hud.levelRemainingSec)}</span>
              </span>
            </div>
          </div>

          {/* Dynamic Day-Night & Camera View Quick Triggers */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCycleTime}
              title="Cycle Time of Day (T)"
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-cyan-300/75 bg-white/92 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-800 shadow transition-colors hover:border-amber-400 dark:border-cyan-500/35 dark:bg-slate-900/92 dark:text-slate-200"
            >
              <PhaseIcon phase={hud.timePhase} />
              <span>{hud.timePhase}</span>
              <span className="text-slate-400">·</span>
              <span className="font-mono-num text-[11px] text-cyan-700 dark:text-cyan-300">
                Snow {Math.round(hud.snowfallIntensity * 100)}%
              </span>
            </button>

            <button
              type="button"
              onClick={onCycleCameraView}
              title="Switch Camera View (C) — 5:00 limit per view"
              className={`inline-flex w-fit items-center gap-1.5 rounded-lg border bg-white/92 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shadow transition-colors dark:bg-slate-900/92 ${
                activeRemainingSec <= 15
                  ? 'border-rose-400 text-rose-600 dark:border-rose-500/70 dark:text-rose-300'
                  : activeRemainingSec <= 60
                    ? 'border-amber-400 text-amber-700 dark:border-amber-400/70 dark:text-amber-300'
                    : 'border-cyan-300/75 text-slate-800 hover:border-amber-400 dark:border-cyan-500/35 dark:text-slate-200'
              }`}
            >
              <Camera className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
              <span>{activeViewMeta.shortLabel}</span>
              <span
                className={`font-mono-num text-[11px] font-bold ${
                  activeRemainingSec <= 15
                    ? 'text-rose-600 dark:text-rose-400'
                    : activeRemainingSec <= 60
                      ? 'text-amber-600 dark:text-amber-300'
                      : 'text-teal-700 dark:text-teal-300'
                }`}
              >
                {formatCountdownMmSs(activeRemainingSec)}
              </span>
              <span className="font-mono-num text-[10px] text-slate-400">(C)</span>
            </button>
          </div>
        </div>

        {/* Top-Right: Snow Bucks, Score, Combo Multiplier, Gemini Radio & Controls */}
        <div className="pointer-events-auto flex items-start gap-2">
          {hud.comboMultiplier > 1 && (
            <div className="flex min-w-[104px] flex-col rounded-xl border border-amber-400 bg-white/94 px-3 py-2 shadow-lg dark:bg-slate-900/94">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold tracking-wider text-amber-600 uppercase dark:text-amber-300">
                  Combo
                </span>
                <span className="font-mono-num text-lg font-bold leading-none text-amber-500 dark:text-amber-400">
                  x{hud.comboMultiplier}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-teal-400 to-amber-400"
                  style={{ width: `${Math.round(hud.comboTimerRatio * 100)}%` }}
                />
              </div>
            </div>
          )}

          <div className="rounded-xl border border-teal-400/60 bg-white/92 px-3.5 py-2 text-right shadow-lg dark:border-teal-500/40 dark:bg-slate-900/92">
            <div className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-300">
              ${hud.snowBucks}
            </div>
            <div className="font-mono-num text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {hud.shiftScore.toLocaleString()} pts
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/80 bg-white/92 text-slate-700 shadow-lg transition-colors hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:bg-slate-900/92 dark:text-slate-200 dark:hover:text-amber-300"
            title={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/80 bg-white/92 text-slate-700 shadow-lg transition-colors hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:bg-slate-900/92 dark:text-slate-200 dark:hover:text-amber-300"
            title="Pause Shift (Esc)"
            aria-label="Pause Shift"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom-Center Collapsible Turbo Gauge & Instructions Bar */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1 inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-cyan-300/80 bg-white/92 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-slate-600 uppercase hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900/92 dark:text-slate-400 dark:hover:text-slate-200"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3" />
              <span>Show Bar</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              <span>Hide Bar</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto flex max-w-[94vw] flex-col items-center gap-2 rounded-2xl border border-cyan-300/80 bg-white/94 px-6 py-3 shadow-xl dark:border-cyan-500/40 dark:bg-slate-900/92">
            <div className="flex flex-wrap items-center justify-center gap-4">
              <div className="flex items-baseline gap-1">
                <span className="font-mono-num text-base font-bold text-slate-900 dark:text-slate-100">
                  {displaySpeed}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {speedUnit === 'mph' ? 'MPH' : 'KM/H'}
                </span>
              </div>

              <div className="h-5 w-px bg-slate-300 dark:bg-slate-700" />

              <div className="flex items-center gap-2">
                <Flame
                  className={`h-4 w-4 ${
                    hud.isBoosting ? 'text-cyan-500 dark:text-cyan-400' : 'text-amber-500 dark:text-amber-400'
                  }`}
                />
                <div className="w-28">
                  <div className="mb-0.5 flex justify-between text-[10px] font-semibold uppercase">
                    <span className="text-slate-600 dark:text-slate-300">Turbo</span>
                    <span className="font-mono-num text-cyan-700 dark:text-cyan-300">
                      {Math.round(hud.turboMeter * 100)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-75 ${
                        hud.isBoosting
                          ? 'bg-gradient-to-r from-teal-400 to-cyan-400'
                          : 'bg-gradient-to-r from-amber-400 to-orange-400'
                      }`}
                      style={{ width: `${Math.round(hud.turboMeter * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="hidden h-5 w-px bg-slate-300 dark:bg-slate-700 md:block" />

              {/* Segmented Multi-Angle Camera Selector with 5:00 Per-View Timers */}
              <div
                className="flex flex-wrap items-center justify-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/90"
                role="group"
                aria-label="Camera views"
              >
                {CAMERA_VIEWS.map((view) => {
                  const isActive = cameraView === view.id;
                  const remainingSec =
                    hud.cameraViewRemainingSec?.[view.id] ?? CAMERA_VIEW_TIME_LIMIT_SEC;
                  const expired = remainingSec <= 0;
                  const lowTime = !expired && remainingSec <= 60;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      disabled={expired}
                      onClick={() => onSelectCameraView(view.id)}
                      title={`${view.description} (${formatCountdownMmSs(remainingSec)} left)`}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                        expired
                          ? 'cursor-not-allowed bg-slate-200/70 text-slate-400 line-through opacity-60 dark:bg-slate-900/60 dark:text-slate-600'
                          : isActive
                            ? 'bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950 shadow-xs'
                            : 'text-slate-700 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                      }`}
                    >
                      <span>{view.shortLabel}</span>
                      <span
                        className={`font-mono-num text-[10px] ${
                          expired
                            ? 'text-rose-400 dark:text-rose-500'
                            : isActive
                              ? remainingSec <= 15
                                ? 'text-rose-900'
                                : 'text-slate-900/80'
                              : lowTime
                                ? 'text-amber-600 dark:text-amber-300'
                                : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {formatCountdownMmSs(remainingSec)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-1.5 text-center text-xs font-medium text-slate-700 dark:border-slate-800 dark:text-slate-300 md:text-[12px]">
              <span className="font-semibold text-amber-600 dark:text-amber-300">WASD / Arrows</span> drive ·{' '}
              <span className="font-semibold text-teal-700 dark:text-teal-300">Space</span> drift ·{' '}
              <span className="font-semibold text-cyan-700 dark:text-cyan-300">Shift</span> turbo ·{' '}
              <span className="font-semibold text-teal-700 dark:text-teal-300">C</span> view ·{' '}
              <span className="font-semibold text-amber-600 dark:text-amber-300">T</span> sky ·{' '}
              <span className="font-semibold text-teal-700 dark:text-teal-300">M</span> mute ·{' '}
              <span className="font-semibold text-cyan-700 dark:text-cyan-300">Esc</span> pause
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
