import React, { useState } from 'react';
import {
  Hammer,
  Play,
  Snowflake,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  AlertTriangle,
  Trash2,
  Map as MapIcon,
} from 'lucide-react';
import {
  CUSTOM_LAYOUT_OPTIONS,
  CUSTOM_STARTER_PRESETS,
  CUSTOM_TIME_OPTIONS,
  CustomSectorDraft,
  buildCustomStageConfig,
} from '../game/customSector';
import { formatCountdownMmSs } from '../game/persistence';
import { StageConfig } from '../game/types';

interface CustomSectorBuilderProps {
  onLaunchCustomStage: (stage: StageConfig) => void;
}

const DEFAULT_DRAFT: CustomSectorDraft = {
  name: 'Aurora Ridge Sandbox',
  pattern: 'figureEight',
  timePreset: 'dusk',
  snowfallPct: 45,
  snowDepthMultiplier: 1.15,
  drivewayCount: 3,
  targetClearPct: 68,
  hasIcePatches: false,
};

export const CustomSectorBuilder: React.FC<CustomSectorBuilderProps> = ({
  onLaunchCustomStage,
}) => {
  const [draft, setDraft] = useState<CustomSectorDraft>(DEFAULT_DRAFT);
  const [builtStages, setBuiltStages] = useState<StageConfig[]>([]);

  const handleBuildSector = (overrideDraft?: CustomSectorDraft) => {
    const stage = buildCustomStageConfig(overrideDraft ?? draft);
    setBuiltStages((prev) => [stage, ...prev]);
  };

  const handleRemoveStage = (id: string) => {
    setBuiltStages((prev) => prev.filter((st) => st.id !== id));
  };

  return (
    <div className="rounded-2xl border border-cyan-300/80 bg-white/95 p-5 shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900/92 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400/25 via-cyan-400/25 to-amber-400/25 text-teal-600 dark:text-teal-300">
            <MapIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
              Custom 3D Sector Builder
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Design road geometry, alpine lighting, snowstorm depth, and black-ice hazards locally.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleBuildSector()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400 px-4 py-2 font-display text-sm font-bold whitespace-nowrap text-slate-950 shadow-md transition-transform hover:brightness-105 active:scale-[0.98]"
        >
          <Hammer className="h-4 w-4" />
          <span>Build Sector</span>
        </button>
      </div>

      {/* Two-Column Asymmetric Layout: Builder Controls (Left) + Presets & Queue (Right) */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Structured Sector Controls */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75 lg:col-span-7">
          {/* Sector Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Sector Name
              <input
                type="text"
                maxLength={42}
                value={draft.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Frostpeak Figure-Eight"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          {/* Road Pattern Cards */}
          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              Road Network Pattern
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CUSTOM_LAYOUT_OPTIONS.map((opt) => {
                const active = draft.pattern === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, pattern: opt.id }))}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                      active
                        ? 'border-cyan-500 bg-cyan-500/15 text-slate-900 shadow-xs dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-slate-50'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <div className="font-display text-xs font-bold">{opt.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {opt.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time of Day Segmented Buttons */}
          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              Sky &amp; Aurora Phase
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CUSTOM_TIME_OPTIONS.map((t) => {
                const active = draft.timePreset === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, timePreset: t.id }))}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
                      active
                        ? 'border-amber-400 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-xs'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {t.id === 'dawn' && <Sunrise className="h-3.5 w-3.5" />}
                    {t.id === 'noon' && <Sun className="h-3.5 w-3.5" />}
                    {t.id === 'dusk' && <Sunset className="h-3.5 w-3.5" />}
                    {t.id === 'night' && <Moon className="h-3.5 w-3.5" />}
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Numeric Sliders */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-200">Snowfall Intensity</span>
                <span className="font-mono-num font-bold text-cyan-700 dark:text-cyan-300">
                  {draft.snowfallPct}%
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={95}
                step={5}
                value={draft.snowfallPct}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, snowfallPct: Number(e.target.value) }))
                }
                className="mt-2 w-full accent-cyan-500"
              />
            </label>

            <label className="block rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-200">Snow Drift Depth</span>
                <span className="font-mono-num font-bold text-teal-700 dark:text-teal-300">
                  {draft.snowDepthMultiplier.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.65}
                step={0.05}
                value={draft.snowDepthMultiplier}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, snowDepthMultiplier: Number(e.target.value) }))
                }
                className="mt-2 w-full accent-teal-500"
              />
            </label>

            <label className="block rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-200">Clear Goal %</span>
                <span className="font-mono-num font-bold text-amber-600 dark:text-amber-300">
                  {draft.targetClearPct}%
                </span>
              </div>
              <input
                type="range"
                min={45}
                max={85}
                step={1}
                value={draft.targetClearPct}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, targetClearPct: Number(e.target.value) }))
                }
                className="mt-2 w-full accent-amber-500"
              />
            </label>

            <label className="block rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-200">Cabin Driveways</span>
                <span className="font-mono-num font-bold text-slate-800 dark:text-slate-100">
                  {draft.drivewayCount}
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={5}
                step={1}
                value={draft.drivewayCount}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, drivewayCount: Number(e.target.value) }))
                }
                className="mt-2 w-full accent-cyan-500"
              />
            </label>
          </div>

          {/* Black Ice Hazard Toggle */}
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-xs">
              <AlertTriangle className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
              <div>
                <div className="font-bold text-slate-800 dark:text-slate-100">
                  Black Ice Traction Hazard
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Clears slick frozen tarmac beneath snow (+$40 bonus payout).
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({ ...prev, hasIcePatches: !prev.hasIcePatches }))
              }
              className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                draft.hasIcePatches
                  ? 'bg-gradient-to-r from-cyan-400 to-teal-400 text-slate-950 shadow-xs'
                  : 'border border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {draft.hasIcePatches ? 'Ice On' : 'Ice Off'}
            </button>
          </div>
        </div>

        {/* Right: Quick Templates + Built Sector Queue */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Quick Presets */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
              <Snowflake className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
              <span>Quick Starter Templates</span>
            </div>
            <div className="mt-2.5 flex flex-col gap-1.5">
              {CUSTOM_STARTER_PRESETS.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => {
                    setDraft(preset.draft);
                    handleBuildSector(preset.draft);
                  }}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <span className="truncate">{preset.title}</span>
                  <span className="shrink-0 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                    + Build
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Ready-to-Plow Custom Sectors */}
          <div className="flex flex-1 flex-col rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Built Custom Sectors
              </span>
              <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                {builtStages.length} ready
              </span>
            </div>

            <div className="cozy-scrollbar mt-2.5 max-h-64 flex-1 space-y-2 overflow-y-scroll pr-1">
              {builtStages.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-4 text-xs leading-relaxed text-slate-500 dark:border-slate-800">
                  Configure your layout, storm depth, and clear goal, then click{' '}
                  <strong>Build Sector</strong> or pick a starter template to launch straight into 3D
                  plowing.
                </div>
              ) : (
                builtStages.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-cyan-300 bg-white p-2.5 dark:border-cyan-500/35 dark:bg-slate-900"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-bold text-cyan-700 dark:text-cyan-200">
                        {st.name}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {st.subtitle} · Goal {st.targetClearPct}% · {formatCountdownMmSs(st.timeLimitSec)}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleRemoveStage(st.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 hover:border-rose-400 hover:text-rose-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                        aria-label={`Delete ${st.name}`}
                        title="Remove custom sector"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onLaunchCustomStage(st)}
                        className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-slate-950 hover:brightness-105"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Plow</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
