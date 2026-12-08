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
  Radio,
} from 'lucide-react';
import { HudSnapshot, TimePhaseLabel } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onCycleTime: () => void;
  onOpenGeminiStudio: () => void;
}

function PhaseIcon({ phase }: { phase: TimePhaseLabel }) {
  if (phase === 'Dawn') return <Sunrise className="h-3.5 w-3.5 text-amber-300" />;
  if (phase === 'Alpine Noon') return <Sun className="h-3.5 w-3.5 text-yellow-300" />;
  if (phase === 'Golden Dusk') return <Sunset className="h-3.5 w-3.5 text-orange-400" />;
  return <Moon className="h-3.5 w-3.5 text-sky-300" />;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onPause,
  onCycleTime,
  onOpenGeminiStudio,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const progressRatio = Math.min(1, hud.clearedPct / Math.max(1, hud.targetPct));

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
        {/* Top-Left: Sector Progress & Dynamic Time/Weather */}
        <div className="pointer-events-auto flex flex-col gap-2">
          <div className="min-w-[230px] rounded-xl border border-slate-700/90 bg-slate-900/90 px-3.5 py-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-4">
              <span className="font-display text-sm font-bold text-slate-50">
                {hud.stageName}
              </span>
              <span className="font-mono-num text-xs font-bold text-amber-300">
                {hud.clearedPct}% / {hud.targetPct}%
              </span>
            </div>

            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-150"
                style={{ width: `${Math.round(progressRatio * 100)}%` }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-300">
              <span>
                Driveways:{' '}
                <strong className="font-mono-num text-emerald-300">
                  {hud.drivewaysCleared}/{hud.drivewaysTotal}
                </strong>
              </span>
              <span className="font-mono-num text-slate-400">{hud.elapsedSec}s</span>
            </div>
          </div>

          {/* Dynamic Day-Night & Snowfall Pill */}
          <button
            type="button"
            onClick={onCycleTime}
            title="Cycle Time of Day (T)"
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-700/90 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 shadow transition-colors hover:border-amber-400/70"
          >
            <PhaseIcon phase={hud.timePhase} />
            <span>{hud.timePhase}</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-num text-[11px] text-sky-200">
              Snow {Math.round(hud.snowfallIntensity * 100)}%
            </span>
          </button>
        </div>

        {/* Top-Right: Snow Bucks, Score, Combo Multiplier, Gemini Radio & Controls */}
        <div className="pointer-events-auto flex items-start gap-2">
          {hud.comboMultiplier > 1 && (
            <div className="flex min-w-[104px] flex-col rounded-xl border border-amber-400/80 bg-slate-900/92 px-3 py-2 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  Combo
                </span>
                <span className="font-mono-num text-lg font-bold leading-none text-amber-400">
                  x{hud.comboMultiplier}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${Math.round(hud.comboTimerRatio * 100)}%` }}
                />
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-700/90 bg-slate-900/90 px-3.5 py-2 text-right shadow-lg">
            <div className="font-mono-num text-sm font-bold text-emerald-300">
              ${hud.snowBucks}
            </div>
            <div className="font-mono-num text-[11px] font-medium text-slate-300">
              {hud.shiftScore.toLocaleString()} pts
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenGeminiStudio}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/90 bg-slate-900/90 px-3 text-xs font-semibold text-amber-300 shadow-lg transition-colors hover:border-amber-400"
            title="Alpine Radio & Gemini Storm Architect"
          >
            <Radio className="h-4 w-4" />
            <span className="hidden sm:inline">Radio</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/90 bg-slate-900/90 text-slate-200 shadow-lg transition-colors hover:border-amber-400/70 hover:text-amber-300"
            title={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/90 bg-slate-900/90 text-slate-200 shadow-lg transition-colors hover:border-amber-400/70 hover:text-amber-300"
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
          className="pointer-events-auto mb-1 inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-slate-700/90 bg-slate-900/90 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase hover:text-slate-200"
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
          <div className="pointer-events-auto flex flex-col items-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/92 px-8 py-3 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="flex items-baseline gap-1">
                <span className="font-mono-num text-base font-bold text-slate-100">
                  {hud.speedKmh}
                </span>
                <span className="text-[10px] font-semibold text-slate-400">KM/H</span>
              </div>

              <div className="h-5 w-px bg-slate-700" />

              <div className="flex items-center gap-2">
                <Flame
                  className={`h-4 w-4 ${
                    hud.isBoosting ? 'text-sky-400' : 'text-amber-400'
                  }`}
                />
                <div className="w-28">
                  <div className="mb-0.5 flex justify-between text-[10px] font-semibold uppercase">
                    <span className="text-slate-300">Turbo</span>
                    <span className="font-mono-num text-sky-300">
                      {Math.round(hud.turboMeter * 100)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-75 ${
                        hud.isBoosting ? 'bg-sky-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${Math.round(hud.turboMeter * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-1.5 text-center text-xs font-medium text-slate-300 md:text-[13px]">
              Use <span className="text-amber-300">WASD / Arrow Keys</span> to drive ·{' '}
              <span className="text-amber-300">Space</span> to drift for boost bursts ·{' '}
              <span className="text-amber-300">Shift</span> for turbo ·{' '}
              <span className="text-amber-300">T</span> to cycle time of day ·{' '}
              <span className="text-amber-300">M</span> to mute ·{' '}
              <span className="text-amber-300">Esc</span> to pause
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
