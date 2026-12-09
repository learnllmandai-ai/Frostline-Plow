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
  Navigation,
  UserPlus,
  Megaphone,
  ShieldCheck,
  Radio,
  SkipBack,
  SkipForward,
  Mic,
  Siren,
  PhoneCall,
  Shield,
} from 'lucide-react';
import {
  CAMERA_VIEWS,
  SYNTHWAVE_RADIO_TRACKS,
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
  onInvitePassenger: () => void;
  onHonkHorn: () => void;
  onToggleRadio: () => void;
  onCycleRadioTrack: (delta: number) => void;
  onSelectRadioTrack: (index: number) => void;
}

function PhaseIcon({ phase }: { phase: TimePhaseLabel }) {
  if (phase === 'Miami Dawn') return <Sunrise className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />;
  if (phase === 'Vice Noon') return <Sun className="h-3.5 w-3.5 text-amber-500 dark:text-yellow-300" />;
  if (phase === 'Neon Dusk') return <Sunset className="h-3.5 w-3.5 text-pink-500 dark:text-pink-400" />;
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
  onInvitePassenger,
  onHonkHorn,
  onToggleRadio,
  onCycleRadioTrack,
  onSelectRadioTrack,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const faresRatio = Math.min(1, hud.faresCompleted / Math.max(1, hud.faresTarget));
  const displaySpeed =
    speedUnit === 'mph' ? Math.round(hud.speedKmh * 0.621371) : hud.speedKmh;
  const activeViewMeta =
    CAMERA_VIEWS.find((v) => v.id === cameraView) ?? CAMERA_VIEWS[2];

  // GTA-style bus-relative rotating mini-radar scaled for the 220x220 mega metropolis
  const { playerX, playerZ, playerHeading, roads, beacons } = hud.miniMap;
  const fwdX = -Math.sin(playerHeading);
  const fwdZ = -Math.cos(playerHeading);
  const rightX = Math.cos(playerHeading);
  const rightZ = -Math.sin(playerHeading);
  const radarScale = 0.29;

  const toRadar = (wx: number, wz: number): [number, number] => {
    const dx = wx - playerX;
    const dz = wz - playerZ;
    const rx = dx * rightX + dz * rightZ;
    const ry = -(dx * fwdX + dz * fwdZ);
    return [rx * radarScale, ry * radarScale];
  };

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

      {/* Live DJ Voice Broadcast Ticker (Top-Center when picking up fares) */}
      {hud.djAnnouncement && (
        <div className="pointer-events-none fixed left-1/2 top-4 z-20 w-[min(92vw,440px)] -translate-x-1/2">
          <div className="flex items-start gap-2.5 rounded-xl border border-pink-400/80 bg-slate-950/95 px-3.5 py-2.5 text-xs text-slate-100 shadow-2xl">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-pink-500 to-cyan-400 text-slate-950">
              <Mic className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider text-pink-300 uppercase">
                <span>Live DJ · {hud.radioStationLabel}</span>
              </div>
              <p className="mt-0.5 leading-snug font-medium text-cyan-50">
                &ldquo;{hud.djAnnouncement}&rdquo;
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: District Fares Progress, Level Timer, Weather & Active Trip Dispatch */}
        <div className="pointer-events-auto flex flex-col gap-2">
          <div className="min-w-[260px] max-w-[310px] rounded-xl border border-cyan-300/80 bg-white/92 px-3.5 py-2.5 shadow-lg dark:border-cyan-500/40 dark:bg-slate-900/92">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                  District {hud.stageIndex + 1}/{TOTAL_CAMPAIGN_LEVELS} · Metro Bus
                </div>
                <div className="truncate font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                  {hud.stageName}
                </div>
              </div>
              <span className="shrink-0 font-mono-num text-xs font-bold text-amber-600 dark:text-amber-300">
                {hud.faresCompleted}/{hud.faresTarget} Fares
              </span>
            </div>

            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400 transition-all duration-150"
                style={{ width: `${Math.round(faresRatio * 100)}%` }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-3 text-[11px] text-slate-600 dark:text-slate-300">
              <span>
                {hud.activeTrip
                  ? `${hud.activeTrip.passengerCount} Riders Aboard Bus`
                  : 'Cruising Bus Stops'}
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

          {/* Dynamic Sky Phase & Camera View Quick Triggers */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCycleTime}
              title="Cycle Vice Sky Phase (T)"
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-cyan-300/75 bg-white/92 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 text-slate-800 shadow transition-colors hover:border-amber-400 dark:border-cyan-500/35 dark:bg-slate-900/92 dark:text-slate-200"
            >
              <PhaseIcon phase={hud.timePhase} />
              <span>{hud.timePhase}</span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="font-mono-num text-[11px] text-cyan-700 dark:text-cyan-300">
                Mist {Math.round(hud.snowfallIntensity * 100)}%
              </span>
            </button>

            <button
              type="button"
              onClick={onCycleCameraView}
              title="Switch Camera View (C)"
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-cyan-300/75 bg-white/92 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 text-slate-800 shadow transition-colors hover:border-amber-400 dark:border-cyan-500/35 dark:bg-slate-900/92 dark:text-slate-200"
            >
              <Camera className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
              <span>{activeViewMeta.shortLabel}</span>
              <span className="font-mono-num text-[10px] text-slate-400">(C)</span>
            </button>
          </div>

          {/* Injured Pedestrian Calling Police Countdown */}
          {hud.policeCallRemainingSec !== null && !hud.policeChaseActive && (
            <div className="max-w-[310px] rounded-xl border-2 border-amber-400/85 bg-slate-950/94 px-3.5 py-2.5 text-slate-50 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-amber-300 uppercase">
                  <PhoneCall className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>Calling Police</span>
                </div>
                <span className="shrink-0 font-mono-num text-xs font-bold text-rose-300">
                  {hud.policeCallRemainingSec}s
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-200">
                Hurt pedestrian is dialing 911 — cruiser will slowly roll out soon!
              </div>
            </div>
          )}

          {/* Active Police Pursuit Alert Banner */}
          {hud.policeChaseActive && (
            <div className="max-w-[310px] rounded-xl border-2 border-rose-500/85 bg-slate-950/94 px-3.5 py-2.5 text-slate-50 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-rose-400 uppercase">
                  <Siren className="h-4 w-4 shrink-0 text-sky-400" />
                  <span>Police Pursuit!</span>
                </div>
                <div className="flex shrink-0 items-center gap-2 font-mono-num text-xs font-bold">
                  {hud.policeChaseRemainingSec !== null && (
                    <span className="text-cyan-300">{hud.policeChaseRemainingSec}s left</span>
                  )}
                  {hud.policeDistanceMeters !== null && (
                    <>
                      <span className="text-slate-500" aria-hidden="true">·</span>
                      <span className="text-amber-300">{hud.policeDistanceMeters}m</span>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-1 text-[11px] text-slate-200">
                Evade for 1 min or finish fares — if not caught, cops return to their station!
              </div>
            </div>
          )}

          {/* Police Standing Down / Returning to Station Banner */}
          {hud.policeStandingDown && !hud.policeChaseActive && (
            <div className="max-w-[310px] rounded-xl border border-emerald-400/75 bg-slate-950/92 px-3.5 py-2.5 text-slate-50 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-emerald-300 uppercase">
                <Shield className="h-4 w-4 shrink-0 text-sky-400" />
                <span>Cops Returning to Station</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-200">
                1 minute survived — Vice PD is heading back and won&apos;t bother you.
              </div>
            </div>
          )}

          {/* Active Trip Dispatch Card */}
          {hud.activeTrip && (
            <div className="max-w-[310px] rounded-xl border border-pink-400/70 bg-white/94 px-3.5 py-2.5 shadow-xl dark:border-pink-400/45 dark:bg-slate-900/94">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-pink-600 dark:text-pink-300">
                  <Navigation className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{hud.activeTrip.destinationStopName}</span>
                </div>
                <span className="shrink-0 font-mono-num text-xs font-bold text-cyan-700 dark:text-cyan-300">
                  {hud.activeTrip.distanceMeters}m
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                <div className="flex min-w-0 items-center gap-1.5">
                  <div className="flex -space-x-1.5 shrink-0">
                    {hud.activeTrip.groupColors.map((col, idx) => (
                      <span
                        key={idx}
                        className="flex h-4 w-4 items-center justify-center rounded-full border border-white font-display text-[9px] font-bold text-slate-950 dark:border-slate-900"
                        style={{ backgroundColor: col }}
                      >
                        {hud.activeTrip?.passengerNames[idx]?.charAt(0) ?? ''}
                      </span>
                    ))}
                  </div>
                  <span className="truncate">
                    <strong className="text-slate-900 dark:text-slate-100">
                      Group ({hud.activeTrip.passengerCount})
                    </strong>
                    <span aria-hidden="true"> · </span>
                    {hud.activeTrip.passengerName}
                  </span>
                </div>
                <span className="shrink-0 font-mono-num font-bold text-emerald-600 dark:text-emerald-300">
                  ${hud.activeTrip.currentFare} + ${hud.activeTrip.tipBonus}
                </span>
              </div>

              <div className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-800">
                <div className="mb-1 flex items-center justify-between text-[10px] font-semibold">
                  <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                    <ShieldCheck className="h-3 w-3 text-teal-500" />
                    <span>VIP Coach Comfort</span>
                  </span>
                  <span
                    className={`font-mono-num font-bold ${
                      hud.activeTrip.vipSatisfactionPct >= 75
                        ? 'text-emerald-600 dark:text-emerald-300'
                        : hud.activeTrip.vipSatisfactionPct >= 50
                          ? 'text-amber-600 dark:text-amber-300'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {Math.round(hud.activeTrip.vipSatisfactionPct)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      hud.activeTrip.vipSatisfactionPct >= 75
                        ? 'bg-gradient-to-r from-teal-400 to-emerald-400'
                        : hud.activeTrip.vipSatisfactionPct >= 50
                          ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                          : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.round(hud.activeTrip.vipSatisfactionPct)}%` }}
                  />
                </div>
                <div className="mt-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                  {hud.activeTrip.needsSlowDown
                    ? 'At bus bay — slow down to open folding doors'
                    : hud.activeTrip.inDropoffZone
                      ? 'Curb arrival — letting rider off'
                      : 'Follow the neon GPS arrow to the drop-off bay'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Vice Cash, Score, Combo, Honk, Mute, Pause + Mega-City Mini-Radar */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-start gap-2">
            {hud.comboMultiplier > 1 && (
              <div className="flex min-w-[98px] flex-col rounded-xl border border-amber-400 bg-white/94 px-3 py-2 shadow-lg dark:bg-slate-900/94">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-amber-600 dark:text-amber-300">
                    Streak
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
                ${hud.snowBucks + hud.shiftEarnings}
              </div>
              <div
                className={`font-mono-num text-[11px] font-medium ${
                  hud.shiftScore < 0
                    ? 'font-bold text-rose-600 dark:text-rose-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {hud.shiftScore.toLocaleString()} pts
              </div>
            </div>

            <button
              type="button"
              onClick={onHonkHorn}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/80 bg-white/92 text-slate-700 shadow-lg transition-colors hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:bg-slate-900/92 dark:text-slate-200 dark:hover:text-amber-300"
              title="Honk Bus Air Horn (H)"
              aria-label="Honk Bus Air Horn"
            >
              <Megaphone className="h-4 w-4" />
            </button>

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

          {/* GTA-Style Rotating Mega-City Radar */}
          <div
            className="relative overflow-hidden rounded-2xl border border-cyan-400/60 bg-slate-950/92 p-1.5 shadow-xl"
            title="Metropolis Dispatch Radar (Green = Bus Stop Hail · Pink = Drop-off Bay)"
          >
            <svg viewBox="-28 -28 56 56" className="h-28 w-28 md:h-32 md:w-32">
              <defs>
                <clipPath id="viceRadarClip">
                  <rect x="-27" y="-27" width="54" height="54" rx="6" />
                </clipPath>
              </defs>
              <rect x="-28" y="-28" width="56" height="56" fill="#081426" />
              <g clipPath="url(#viceRadarClip)">
                {/* 220x220 Island Seawall Boundary */}
                {(() => {
                  const corners = [
                    toRadar(-108, -108),
                    toRadar(108, -108),
                    toRadar(108, 108),
                    toRadar(-108, 108),
                  ];
                  return (
                    <polygon
                      points={corners.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
                      fill="#132238"
                      stroke="#1e3a5f"
                      strokeWidth="0.8"
                    />
                  );
                })()}

                {/* City Boulevards & Avenues */}
                {roads.map((seg, i) => {
                  const [x1, y1] = toRadar(seg.x1, seg.z1);
                  const [x2, y2] = toRadar(seg.x2, seg.z2);
                  return (
                    <line
                      key={i}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={seg.isDriveway ? '#475569' : '#64748b'}
                      strokeWidth={Math.max(1.2, seg.width * radarScale * 0.85)}
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Pickup, Drop-off, Station & Police Beacons (clamped at radar edge if cross-city) */}
                {beacons.map((b, i) => {
                  const [bx, by] = toRadar(b.x, b.z);
                  const clampedX = Math.max(-24, Math.min(24, bx));
                  const clampedY = Math.max(-24, Math.min(24, by));
                  if (b.kind === 'station') {
                    return (
                      <g key={`station-${i}`} transform={`translate(${clampedX.toFixed(1)}, ${clampedY.toFixed(1)})`}>
                        <rect
                          x="-2.4"
                          y="-2.4"
                          width="4.8"
                          height="4.8"
                          rx="1.0"
                          fill="#1d4ed8"
                          stroke="#bae6fd"
                          strokeWidth="0.9"
                        />
                      </g>
                    );
                  }
                  if (b.kind === 'police') {
                    return (
                      <g key={`police-${i}`} transform={`translate(${clampedX.toFixed(1)}, ${clampedY.toFixed(1)})`}>
                        <rect
                          x="-2.8"
                          y="-2.8"
                          width="5.6"
                          height="5.6"
                          rx="1.2"
                          fill="#ef4444"
                          stroke="#38bdf8"
                          strokeWidth="1.2"
                        />
                      </g>
                    );
                  }
                  const isDropoff = b.kind === 'dropoff';
                  return (
                    <g key={`${b.kind}-${i}`} transform={`translate(${clampedX.toFixed(1)}, ${clampedY.toFixed(1)})`}>
                      <circle
                        r={isDropoff ? 3.2 : 2.4}
                        fill={isDropoff ? '#f472b6' : '#34d399'}
                        stroke="#0f172a"
                        strokeWidth="0.7"
                      />
                    </g>
                  );
                })}

                {/* Player Transit Bus Arrow (always points straight UP) */}
                <polygon
                  points="0,-3.8 2.6,3.1 0,1.7 -2.6,3.1"
                  fill="#fbbf24"
                  stroke="#0f172a"
                  strokeWidth="0.7"
                />
              </g>
            </svg>
            <div className="mt-1 flex items-center justify-between px-1 text-[10px] font-semibold text-slate-300">
              <span className="text-emerald-400">Stop</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-pink-400">Drop</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-sky-400">PD</span>
              {hud.policeChaseActive && (
                <>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span className="text-rose-400">Cop</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Cluster: Curbside Passenger Invite Offer + Bus Dashboard Dock (Speed, Nitro, Radio & Cameras) */}
      <div className="flex flex-col items-center gap-2.5">
        {/* Interactive Curbside Passenger Group Invite Card */}
        {hud.nearbyFareOffer && !hud.activeTrip && (
          <div className="pointer-events-auto flex max-w-[94vw] flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/80 bg-white/95 px-4 py-2.5 shadow-2xl dark:border-emerald-400/50 dark:bg-slate-900/95">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex -space-x-2 shrink-0">
                {hud.nearbyFareOffer.groupColors.map((col, idx) => (
                  <span
                    key={idx}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-white font-display text-xs font-bold text-slate-950 shadow dark:border-slate-900"
                    style={{ backgroundColor: col }}
                  >
                    {hud.nearbyFareOffer?.passengerNames[idx]?.charAt(0) ?? ''}
                  </span>
                ))}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-50">
                  <span className="truncate">
                    Group of {hud.nearbyFareOffer.passengerCount} ({hud.nearbyFareOffer.passengerName}) → {hud.nearbyFareOffer.destinationStopName}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                  <span>{hud.nearbyFareOffer.vibeNote}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{hud.nearbyFareOffer.distanceMeters}m</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num font-bold text-emerald-600 dark:text-emerald-300">
                    Est. ${hud.nearbyFareOffer.estimatedFare}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onInvitePassenger}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2 font-display text-xs font-bold whitespace-nowrap shrink-0 text-slate-950 shadow-md transition-transform hover:brightness-105 active:scale-[0.98]"
            >
              <UserPlus className="h-4 w-4" />
              <span>Board Group (E)</span>
            </button>
          </div>
        )}

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="pointer-events-auto mb-1 inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-cyan-300/80 bg-white/92 px-3 py-0.5 text-[10px] font-semibold text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900/92 dark:text-slate-400 dark:hover:text-slate-200"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3 w-3" />
                <span>Show Bus Dash</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" />
                <span>Hide Bus Dash</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto flex max-w-[96vw] flex-col items-center gap-2 rounded-2xl border border-cyan-300/80 bg-white/94 px-5 py-2.5 shadow-xl dark:border-cyan-500/40 dark:bg-slate-900/92">
              {/* Row 1: Speedometer, Nitro, Bus Synthwave Radio Deck & Camera Selector */}
              <div className="flex flex-wrap items-center justify-center gap-3">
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
                  <div className="w-24">
                    <div className="mb-0.5 flex justify-between text-[10px] font-semibold">
                      <span className="text-slate-600 dark:text-slate-300">Nitro</span>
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

                {/* Bus Dashboard Lo-Fi Synthwave Radio Deck */}
                <div
                  className="flex flex-wrap items-center gap-1.5 rounded-xl border border-pink-400/45 bg-slate-100/90 px-2.5 py-1 dark:border-pink-500/35 dark:bg-slate-800/90"
                  role="region"
                  aria-label="Bus dashboard synthwave radio"
                >
                  <button
                    type="button"
                    onClick={onToggleRadio}
                    title={hud.radioEnabled ? 'Turn Lo-Fi Synthwave Radio Off' : 'Turn Lo-Fi Synthwave Radio On'}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                      hud.radioEnabled
                        ? 'bg-gradient-to-r from-pink-500 to-cyan-400 text-slate-950 shadow-xs'
                        : 'bg-slate-200 text-slate-600 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600'
                    }`}
                  >
                    <Radio className="h-3.5 w-3.5" />
                    <span>{hud.radioEnabled ? 'FM ON' : 'FM OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onCycleRadioTrack(-1)}
                    title="Previous Synthwave Station"
                    aria-label="Previous Synthwave Station"
                    className="flex h-6 w-6 items-center justify-center rounded-md text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onCycleRadioTrack(1)}
                    title="Click or press R to switch Lo-Fi Synthwave track"
                    className="flex min-w-[138px] max-w-[175px] flex-col text-left"
                  >
                    <span className="truncate font-mono-num text-[10px] font-bold leading-tight text-pink-600 dark:text-pink-300">
                      {hud.radioStationLabel}
                    </span>
                    <span className="truncate text-[11px] font-semibold leading-tight text-slate-800 dark:text-slate-100">
                      {hud.radioTrackTitle}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onCycleRadioTrack(1)}
                    title="Next Synthwave Station (R)"
                    aria-label="Next Synthwave Station"
                    className="flex h-6 w-6 items-center justify-center rounded-md text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>

                  <div className="hidden items-center gap-0.5 sm:flex" aria-label="Radio track presets">
                    {SYNTHWAVE_RADIO_TRACKS.map((track, idx) => {
                      const active = hud.radioTrackIndex === idx && hud.radioEnabled;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => onSelectRadioTrack(idx)}
                          title={`${track.stationName} (${track.frequency}) — ${track.title}`}
                          className={`h-5 w-5 rounded font-mono-num text-[10px] font-bold transition-colors ${
                            active
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-white/80 text-slate-600 hover:bg-white dark:bg-slate-900/70 dark:text-slate-300 dark:hover:bg-slate-700'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="hidden h-5 w-px bg-slate-300 dark:bg-slate-700 xl:block" />

                {/* Segmented Multi-Angle Camera Selector (No Camera Timers) */}
                <div
                  className="flex flex-wrap items-center justify-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/90"
                  role="group"
                  aria-label="Camera views"
                >
                  {CAMERA_VIEWS.map((view) => {
                    const isActive = cameraView === view.id;
                    return (
                      <button
                        key={view.id}
                        type="button"
                        onClick={() => onSelectCameraView(view.id)}
                        title={view.description}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                          isActive
                            ? 'bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950 shadow-xs'
                            : 'text-slate-700 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                        }`}
                      >
                        <span>{view.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-1.5 text-center text-xs font-medium text-slate-700 dark:border-slate-800 dark:text-slate-300">
                <span className="font-semibold text-amber-600 dark:text-amber-300">WASD</span> drive ·{' '}
                <span className="font-semibold text-emerald-600 dark:text-emerald-300">E</span> board ·{' '}
                <span className="font-semibold text-teal-700 dark:text-teal-300">H</span> horn ·{' '}
                <span className="font-semibold text-pink-600 dark:text-pink-300">R</span> radio ·{' '}
                <span className="font-semibold text-teal-700 dark:text-teal-300">Space</span> drift ·{' '}
                <span className="font-semibold text-cyan-700 dark:text-cyan-300">Shift</span> nitro ·{' '}
                <span className="font-semibold text-teal-700 dark:text-teal-300">C</span> view ·{' '}
                <span className="font-semibold text-amber-600 dark:text-amber-300">T</span> sky ·{' '}
                <span className="font-semibold text-cyan-700 dark:text-cyan-300">Esc</span> pause
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

