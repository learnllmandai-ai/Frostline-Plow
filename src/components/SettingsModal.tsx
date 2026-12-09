import React, { useEffect, useState } from 'react';
import {
  X,
  Settings,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Gauge,
  Sunrise,
  Sunset,
  CloudSnow,
  ZoomIn,
  Sparkles,
  Compass,
  MessageSquare,
  UserCheck,
  LogOut,
  Download,
  RotateCcw,
  Trash2,
  Coins,
  Inbox,
  Star,
  Loader2,
  RefreshCw,
  Radio,
} from 'lucide-react';
import { DriverProfile } from '../game/auth';
import {
  FeedbackRecord,
  fetchOwnerFeedback,
  isOwnerDriver,
} from '../game/feedback';
import {
  CAMERA_VIEWS,
  DEFAULT_SETTINGS,
  LEADERBOARD_REGIONS,
  SYNTHWAVE_RADIO_TRACKS,
  TOTAL_CAMPAIGN_LEVELS,
  formatCountdownMmSs,
} from '../game/persistence';
import {
  CameraViewMode,
  CameraZoomMode,
  EngineVolumeMode,
  GameSettings,
  LeaderboardRegion,
  SaveData,
  SnowfallMode,
  SpeedUnit,
  SteeringMode,
  ThemeMode,
  TimePhaseLabel,
  TrailMode,
} from '../game/types';

interface SettingsModalProps {
  save: SaveData;
  driver: DriverProfile | null;
  timePhase: TimePhaseLabel;
  onClose: () => void;
  onToggleMute: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onSelectTimeOfDay: (timeOfDay: number) => void;
  onOpenOnboarding: () => void;
  onSignOut: () => Promise<void>;
  onResetSave: () => void;
  onSelectRegion: (region: LeaderboardRegion) => void;
}

const TIME_PRESETS: { label: string; value: number; icon: 'dawn' | 'noon' | 'dusk' | 'night' }[] = [
  { label: 'Miami Dawn', value: 0.28, icon: 'dawn' },
  { label: 'Vice Noon', value: 0.5, icon: 'noon' },
  { label: 'Neon Dusk', value: 0.74, icon: 'dusk' },
  { label: 'Vice Night', value: 0.94, icon: 'night' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  save,
  driver,
  timePhase,
  onClose,
  onToggleMute,
  onUpdateSettings,
  onSelectTimeOfDay,
  onOpenOnboarding,
  onSignOut,
  onResetSave,
  onSelectRegion,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [exportedNote, setExportedNote] = useState(false);
  const [feedbackList, setFeedbackList] = useState<FeedbackRecord[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const { settings } = save;
  const ownerAccess = isOwnerDriver(driver);

  const loadInbox = async () => {
    setFeedbackLoading(true);
    setFeedbackError(null);
    try {
      const rows = await fetchOwnerFeedback();
      setFeedbackList(rows);
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Unable to load Level 25 feedback.',
      );
    } finally {
      setFeedbackLoading(false);
    }
  };

  useEffect(() => {
    if (ownerAccess) {
      void loadInbox();
    } else {
      setFeedbackList([]);
    }
  }, [ownerAccess]);

  const handleExportSave = () => {
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vice-cab-save.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportedNote(true);
    window.setTimeout(() => setExportedNote(false), 2500);
  };

  const sectionCls =
    'rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75';
  const inactiveBtnCls =
    'border border-slate-300 bg-white text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-cyan-400';
  const activeBtnCls =
    'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-sm';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 dark:bg-slate-950/70 md:p-6">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-cyan-300/80 bg-white shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-teal-600 dark:text-teal-300" />
            <div>
              <div className="text-[11px] font-bold tracking-widest text-teal-700 uppercase dark:text-teal-300">
                10 Bus &amp; Dispatch Preferences
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                Vice Cab Bus Settings
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-100 text-slate-600 hover:border-cyan-500 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable 10 Features (+ Owner Feedback Inbox if Owner Signed In) */}
        <div className="cozy-scrollbar flex-1 space-y-3.5 overflow-y-scroll p-6 text-sm text-slate-700 dark:text-slate-300">
          {/* 1. Theme Mode (Dark / Light) */}
          <section className={sectionCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {settings.theme === 'dark' ? (
                  <Moon className="h-4 w-4 text-cyan-500 dark:text-cyan-300" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-500" />
                )}
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    01. Appearance Mode
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Switch between Vice Neon Dark Mode and Coastal Daylight Light Mode.
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5">
                {([
                  ['dark', 'Dark Mode'],
                  ['light', 'Light Mode'],
                ] as [ThemeMode, string][]).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: mode })}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                      settings.theme === mode ? activeBtnCls : inactiveBtnCls
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 2. Master Audio & Lo-Fi Synthwave Bus Radio */}
          <section className={sectionCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {save.muted ? (
                  <VolumeX className="h-4 w-4 text-rose-500 dark:text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                )}
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    02. Master Audio &amp; Lo-Fi Synthwave Bus Radio
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Toggle bus radio, live DJ pickup announcements, and tire foley (M / R).
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ radioEnabled: !settings.radioEnabled })}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    settings.radioEnabled
                      ? 'bg-gradient-to-r from-pink-500 to-cyan-400 text-slate-950 shadow-sm'
                      : inactiveBtnCls
                  }`}
                >
                  <Radio className="h-3.5 w-3.5" />
                  <span>{settings.radioEnabled ? 'Radio On' : 'Radio Off'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    save.muted
                      ? 'border border-rose-400/50 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-200'
                      : activeBtnCls
                  }`}
                >
                  {save.muted ? 'Muted' : 'Sound On'}
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-1.5 border-t border-slate-200 pt-3 sm:grid-cols-2 dark:border-slate-800">
              {SYNTHWAVE_RADIO_TRACKS.map((track, idx) => {
                const active = settings.radioTrackIndex === idx && settings.radioEnabled;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ radioEnabled: true, radioTrackIndex: idx })
                    }
                    className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      active ? activeBtnCls : inactiveBtnCls
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold">{track.title}</div>
                      <div className="truncate text-[10px] opacity-80">
                        {track.stationName} · {track.frequency}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono-num text-[10px] font-bold">
                      {track.bpm} BPM
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Engine Vroom Intensity */}
          <section className={sectionCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Gauge className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    03. Bus Diesel &amp; Turbo Intensity
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Adjust how loudly the transit bus diesel-turbo purrs and spools with speed.
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5">
                {([
                  ['quiet', 'Quiet'],
                  ['balanced', 'Balanced'],
                  ['roar', 'Roar'],
                ] as [EngineVolumeMode, string][]).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ engineVroom: mode })}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                      settings.engineVroom === mode ? activeBtnCls : inactiveBtnCls
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 4. Village Lighting & Time of Day */}
          <section className={sectionCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sunrise className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    04. Time of Day &amp; Neon Sky Cycle
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Current phase:{' '}
                    <strong className="text-amber-600 dark:text-amber-300">{timePhase}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ autoCycleTime: !settings.autoCycleTime })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                  settings.autoCycleTime ? activeBtnCls : inactiveBtnCls
                }`}
              >
                {settings.autoCycleTime ? 'Auto Cycle: On' : 'Auto Cycle: Paused'}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {TIME_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onSelectTimeOfDay(preset.value)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap ${inactiveBtnCls}`}
                >
                  {preset.icon === 'dawn' && <Sunrise className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />}
                  {preset.icon === 'noon' && <Sun className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />}
                  {preset.icon === 'dusk' && <Sunset className="h-3.5 w-3.5 text-orange-500 dark:text-amber-400" />}
                  {preset.icon === 'night' && <Moon className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />}
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 5. Tropical Rain & Mist Density */}
          <section className={sectionCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CloudSnow className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    05. Tropical Rain &amp; Mist Density
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tune falling coastal rain and mist across the boulevard.
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5">
                {([
                  ['flurry', 'Clear'],
                  ['normal', 'Coastal'],
                  ['blizzard', 'Monsoon'],
                ] as [SnowfallMode, string][]).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ snowfall: mode })}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                      settings.snowfall === mode ? activeBtnCls : inactiveBtnCls
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 6. Camera Angle & Zoom */}
          <section className={sectionCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ZoomIn className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    06. Camera View &amp; Zoom
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Switch 5 perspectives anytime with C — no camera timer limits.
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5">
                {([
                  ['close', 'Close'],
                  ['standard', 'Standard'],
                  ['wide', 'Wide'],
                ] as [CameraZoomMode, string][]).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ cameraZoom: mode })}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                      settings.cameraZoom === mode ? activeBtnCls : inactiveBtnCls
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
              {CAMERA_VIEWS.map((view) => (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => onUpdateSettings({ cameraView: view.id })}
                  title={view.description}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    settings.cameraView === view.id ? activeBtnCls : inactiveBtnCls
                  }`}
                >
                  <span>{view.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 7. Blade Trail Persistence */}
          <section className={sectionCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    07. Tire &amp; Nitro Trail Effect
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Control how long rear-tire drift marks and nitro streaks persist.
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5">
                {([
                  ['off', 'Off'],
                  ['standard', 'Standard'],
                  ['long', 'Extended'],
                ] as [TrailMode, string][]).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ bladeTrail: mode })}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                      settings.bladeTrail === mode ? activeBtnCls : inactiveBtnCls
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 8. Steering Sensitivity */}
          <section className={sectionCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Compass className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    08. Steering Sensitivity
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Adjust turning speed for tight city corners or sweeping coastal boulevards.
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5">
                {([
                  ['relaxed', 'Relaxed'],
                  ['balanced', 'Balanced'],
                  ['sharp', 'Crisp'],
                ] as [SteeringMode, string][]).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ steering: mode })}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                      settings.steering === mode ? activeBtnCls : inactiveBtnCls
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 9. HUD Speed Units & Floating Callouts */}
          <section className={sectionCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    09. Speed Units &amp; World Popups
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Toggle KM/H or MPH readout and floating combo/cash popups.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {([
                  ['kmh', 'KM/H'],
                  ['mph', 'MPH'],
                ] as [SpeedUnit, string][]).map(([unit, label]) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => onUpdateSettings({ speedUnit: unit })}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                      settings.speedUnit === unit ? activeBtnCls : inactiveBtnCls
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ showCallouts: !settings.showCallouts })}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    settings.showCallouts ? activeBtnCls : inactiveBtnCls
                  }`}
                >
                  Popups: {settings.showCallouts ? 'On' : 'Off'}
                </button>
              </div>
            </div>
          </section>

          {/* 10. Driver Profile, Backup & Save Management */}
          <section className={sectionCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Coins className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    10. Driver Account &amp; Save Data
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {driver
                      ? `${driver.displayName} (Saved 1–25)`
                      : 'Guest Driver (Session 0–25 · Resets on exit & after Lv.25)'}{' '}
                    ·{' '}
                    <strong className="font-mono-num text-emerald-600 dark:text-emerald-300">
                      ${save.snowBucks}
                    </strong>{' '}
                    · {save.unlockedStageIndex + 1}/{TOTAL_CAMPAIGN_LEVELS} Districts
                  </p>
                </div>
              </div>

              {driver ? (
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-700 hover:border-rose-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-slate-950 hover:brightness-105"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Google Sign-In</span>
                </button>
              )}
            </div>

            {/* Competing Leaderboard Region */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Leaderboard Region
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Choose which regional Top 10 ranking your clear times compete in.
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {LEADERBOARD_REGIONS.map((reg) => (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => onSelectRegion(reg.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                      save.region === reg.id ? activeBtnCls : inactiveBtnCls
                    }`}
                    title={reg.label}
                  >
                    {reg.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportSave}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${inactiveBtnCls}`}
                >
                  <Download className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>{exportedNote ? 'Save Downloaded!' : 'Export Save JSON'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...DEFAULT_SETTINGS })}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${inactiveBtnCls}`}
                >
                  <RotateCcw className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                  <span>Restore Defaults</span>
                </button>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-rose-600 hover:border-rose-500 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Reset Save</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-rose-600 dark:text-rose-300">
                    Erase progress?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetSave();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${inactiveBtnCls}`}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Owner-Only Level 25 Feedback Inbox (Firestore) */}
          {ownerAccess && (
            <section className="rounded-xl border border-teal-400/60 bg-teal-50/70 p-4 dark:border-teal-500/40 dark:bg-teal-950/25">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Inbox className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      Creator Feedback Inbox (Level 25 Responses)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Only visible to verified owner account ({driver?.email}).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={feedbackLoading}
                  onClick={() => void loadInbox()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-teal-400 to-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:brightness-105 disabled:opacity-60"
                >
                  {feedbackLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  <span>Refresh</span>
                </button>
              </div>

              {feedbackError && (
                <div className="mt-2 rounded-lg bg-rose-500/15 p-2 text-xs text-rose-700 dark:text-rose-200">
                  {feedbackError}
                </div>
              )}

              <div className="mt-3 space-y-2">
                {feedbackLoading && feedbackList.length === 0 ? (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Loading player feedback from Firestore...
                  </div>
                ) : feedbackList.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    No Level 25 feedback submissions yet.
                  </div>
                ) : (
                  feedbackList.map((fb) => (
                    <div
                      key={fb.id}
                      className="rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {fb.driverName}
                          {fb.driverEmail ? ` (${fb.driverEmail})` : ''}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-num font-bold text-amber-600 dark:text-amber-300">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          {fb.rating}/5
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-teal-700 dark:text-teal-300">
                        <span>Liked: {fb.favoritePart}</span>
                        <span>·</span>
                        <span>Difficulty: {fb.difficultyFeel}</span>
                      </div>
                      <p className="mt-1.5 text-slate-700 dark:text-slate-300">{fb.message}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 px-6 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400 px-5 py-2 font-display text-sm font-bold text-slate-950 shadow hover:brightness-105"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
