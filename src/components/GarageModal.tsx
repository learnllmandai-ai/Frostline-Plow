import React, { useState } from 'react';
import {
  Wrench,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Loader2,
  AlertCircle,
  Palette,
  Lock,
  Check,
  Play,
  Sliders,
  Volume2,
  Lightbulb,
  RotateCw,
  Gauge,
  ShieldCheck,
} from 'lucide-react';
import { fetchGarageAdvice } from '../game/geminiClient';
import {
  BLADE_STYLES,
  DRIVE_TUNES,
  PAINT_BUY_COST,
  PAINT_LIVERIES,
  ROOF_GEARS,
  UNDERGLOW_OPTIONS,
  UPGRADE_DEFS,
  computeTruckStats,
  getUpgradeCost,
} from '../game/persistence';
import { STAGES } from '../game/stages';
import {
  BladeStyleId,
  DriveTuneId,
  GeminiGarageAdviceResponse,
  PaintLiveryId,
  RigCustomization,
  RoofGearId,
  SpeedUnit,
  UnderglowId,
  UpgradeKey,
  UpgradeLevels,
} from '../game/types';

interface GarageModalProps {
  snowBucks: number;
  upgrades: UpgradeLevels;
  unlockedPaints: PaintLiveryId[];
  selectedPaint: PaintLiveryId;
  unlockedBladeStyles: BladeStyleId[];
  unlockedRoofGears: RoofGearId[];
  unlockedUnderglows: UnderglowId[];
  rigCustomization: RigCustomization;
  speedUnit: SpeedUnit;
  nextStageIndex: number;
  nextStageName: string;
  canStartNextStage: boolean;
  isPausedShift?: boolean;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectOrBuyPaint: (paintId: PaintLiveryId) => void;
  onSelectOrBuyBladeStyle: (id: BladeStyleId) => void;
  onSelectOrBuyRoofGear: (id: RoofGearId) => void;
  onSelectOrBuyUnderglow: (id: UnderglowId) => void;
  onSelectDriveTune: (id: DriveTuneId) => void;
  onRotateTurntable: (deltaRad: number) => void;
  onToggleAutoSpin: (enabled: boolean) => void;
  onTestHornBeams: () => void;
  onTestEngineRev: () => void;
  onContinue: () => void;
  onBackToPause?: () => void;
  onReturnTitle: () => void;
}

type GarageTab = 'upgrades' | 'paintGear' | 'tuningBay';

const PAINT_HINT_LEVEL: Partial<Record<PaintLiveryId, number>> = {
  'aurora-teal': 2,
  'alpine-cyan': 5,
  'crimson-rescue': 9,
  'glacier-pearl': 13,
  'starlight-violet': 17,
  'pine-emerald': 21,
};

export const GarageModal: React.FC<GarageModalProps> = ({
  snowBucks,
  upgrades,
  unlockedPaints,
  selectedPaint,
  unlockedBladeStyles,
  unlockedRoofGears,
  unlockedUnderglows,
  rigCustomization,
  speedUnit,
  nextStageIndex,
  nextStageName,
  canStartNextStage,
  isPausedShift = false,
  onBuyUpgrade,
  onSelectOrBuyPaint,
  onSelectOrBuyBladeStyle,
  onSelectOrBuyRoofGear,
  onSelectOrBuyUnderglow,
  onSelectDriveTune,
  onRotateTurntable,
  onToggleAutoSpin,
  onTestHornBeams,
  onTestEngineRev,
  onContinue,
  onBackToPause,
  onReturnTitle,
}) => {
  const [activeTab, setActiveTab] = useState<GarageTab>('upgrades');
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [advice, setAdvice] = useState<GeminiGarageAdviceResponse | null>(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);

  const stats = computeTruckStats(upgrades, rigCustomization);
  const topSpeedKmh = Math.round(stats.maxSpeed * 4.2);
  const displayTopSpeed =
    speedUnit === 'mph' ? Math.round(topSpeedKmh * 0.621371) : topSpeedKmh;

  const handleAskOtto = async () => {
    setAdviceLoading(true);
    setAdviceError(null);
    const nextStage = STAGES[nextStageIndex] ?? STAGES[0];
    try {
      const res = await fetchGarageAdvice({
        snowBucks,
        upgrades,
        nextStageName: nextStage.name,
        nextStageHasIce: nextStage.hasIcePatches,
        nextStageSnowDepth: nextStage.snowDepthMultiplier,
      });
      setAdvice(res);
      setActiveTab('upgrades');
    } catch (err) {
      setAdviceError(err instanceof Error ? err.message : 'Unable to reach Mechanic Otto.');
    } finally {
      setAdviceLoading(false);
    }
  };

  return (
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-900/20 p-4 pb-20 dark:bg-slate-950/30 md:p-6 md:pb-20">
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col justify-between gap-6">
        {/* Top Perimeter Header + Live Bay Quick Controls keeping center-top 3D truck preview clear */}
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-xl border border-cyan-300/80 bg-white/94 px-4 py-2.5 shadow-xl dark:border-cyan-500/40 dark:bg-slate-900/92">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-teal-700 uppercase dark:text-teal-300">
                <Wrench className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                <span>Vice Cab Bus Depot &amp; Custom Shop</span>
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                Bus Upgrades, Metallic Paint &amp; Roof Gear
              </h2>
            </div>

            {/* Compact Turntable Quick Spin in Top Bar */}
            <div className="flex items-center gap-1 rounded-xl border border-cyan-300/80 bg-white/94 p-1.5 shadow-xl dark:border-cyan-500/40 dark:bg-slate-900/92">
              <button
                type="button"
                onClick={() => {
                  setAutoSpin(false);
                  onRotateTurntable(-0.55);
                }}
                className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                title="Rotate truck left"
              >
                ↺
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !autoSpin;
                  setAutoSpin(next);
                  onToggleAutoSpin(next);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                  autoSpin
                    ? 'bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>{autoSpin ? 'Spinning' : 'Spin'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoSpin(false);
                  onRotateTurntable(0.55);
                }}
                className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                title="Rotate truck right"
              >
                ↻
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={adviceLoading}
              onClick={() => void handleAskOtto()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-white/94 px-3.5 py-2.5 text-xs font-bold whitespace-nowrap text-cyan-800 shadow-xl transition-colors hover:border-cyan-500 disabled:opacity-60 dark:border-cyan-500/45 dark:bg-slate-900/92 dark:text-cyan-200 dark:hover:bg-slate-800"
            >
              {adviceLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-cyan-500" />
              ) : (
                <Sparkles className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
              )}
              <span>Ask Mechanic Otto (Gemini)</span>
            </button>

            <div className="rounded-xl border border-teal-400/60 bg-white/94 px-4 py-2 text-right shadow-xl dark:border-teal-500/40 dark:bg-slate-900/92">
              <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Available Funds
              </div>
              <div className="font-mono-num text-xl font-bold text-emerald-600 dark:text-emerald-300">
                ${snowBucks}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Dock 3-Tab Garage Workshop */}
        <div className="mx-auto w-full max-w-5xl shrink-0 rounded-2xl border border-cyan-300/80 bg-white/95 p-4 shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900/94 md:p-5">
          {/* Segmented Tab Navigation + Live Rig Stat Telemetry */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div
              className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/90"
              role="tablist"
              aria-label="Garage workshop sections"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'upgrades'}
                onClick={() => setActiveTab('upgrades')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                  activeTab === 'upgrades'
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-xs'
                    : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>Mechanical Upgrades</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'paintGear'}
                onClick={() => setActiveTab('paintGear')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                  activeTab === 'paintGear'
                    ? 'bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950 shadow-xs'
                    : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Palette className="h-3.5 w-3.5" />
                <span>Paint &amp; 3D Bus Gear</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'tuningBay'}
                onClick={() => setActiveTab('tuningBay')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                  activeTab === 'tuningBay'
                    ? 'bg-gradient-to-r from-cyan-400 to-amber-400 text-slate-950 shadow-xs'
                    : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Sliders className="h-3.5 w-3.5" />
                <span>Drivetrain &amp; Bay Test</span>
              </button>
            </div>

            {/* Live Performance Telemetry Strip */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              <span>
                Hail:{' '}
                <strong className="font-mono-num text-teal-700 dark:text-teal-300">
                  {stats.hailRadius.toFixed(1)}m
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Top:{' '}
                <strong className="font-mono-num text-cyan-700 dark:text-cyan-300">
                  {displayTopSpeed} {speedUnit === 'mph' ? 'MPH' : 'KM/H'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Grip:{' '}
                <strong className="font-mono-num text-amber-600 dark:text-amber-300">
                  {Math.round((stats.grip / 7.4) * 100)}%
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Nitro:{' '}
                <strong className="font-mono-num text-slate-900 dark:text-slate-100">
                  {stats.turboCapacitySec.toFixed(1)}s
                </strong>
              </span>
            </div>
          </div>

          {advice && (
            <div className="mb-3 rounded-xl border border-cyan-400/50 bg-cyan-50 px-4 py-2.5 text-xs dark:bg-cyan-950/40">
              <div className="font-display font-bold text-cyan-800 dark:text-cyan-300">
                Mechanic Otto recommends: {advice.title}
              </div>
              <p className="mt-0.5 text-slate-700 dark:text-slate-200">{advice.reasoning}</p>
            </div>
          )}

          {adviceError && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-rose-400/50 bg-rose-50 px-4 py-2 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>{adviceError}</span>
              </div>
              <button
                type="button"
                disabled={adviceLoading}
                onClick={() => void handleAskOtto()}
                className="shrink-0 rounded bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold hover:bg-rose-500/35"
              >
                Retry
              </button>
            </div>
          )}

          {/* TAB 1: Mechanical Upgrades */}
          {activeTab === 'upgrades' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {UPGRADE_DEFS.map((def) => {
                const level = upgrades[def.key] ?? 0;
                const isMax = level >= def.maxLevel;
                const cost = getUpgradeCost(def, level);
                const canAfford = !isMax && snowBucks >= cost;
                const isRecommended = advice?.recommendedUpgrade === def.key;

                return (
                  <div
                    key={def.key}
                    className={`flex flex-col justify-between rounded-xl border p-3 ${
                      isRecommended
                        ? 'border-cyan-500 bg-cyan-50/90 dark:border-cyan-400 dark:bg-cyan-950/35'
                        : 'border-slate-200 bg-slate-50 dark:border-slate-700/80 dark:bg-slate-800/85'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                          {def.name}
                        </span>
                        <span className="font-mono-num text-[11px] font-bold text-amber-600 dark:text-amber-300">
                          Lv.{level}/{def.maxLevel}
                        </span>
                      </div>

                      <div className="mt-1.5 flex gap-1">
                        {Array.from({ length: def.maxLevel }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-1.5 flex-1 rounded-sm ${
                              idx < level
                                ? 'bg-gradient-to-r from-teal-400 to-amber-400'
                                : 'bg-slate-200 dark:bg-slate-700'
                            }`}
                          />
                        ))}
                      </div>

                      <p className="mt-2 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                        {def.tagline}
                      </p>
                    </div>

                    <div className="mt-3">
                      <div className="mb-1.5 font-mono-num text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                        {def.statLabel(level)}
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyUpgrade(def.key)}
                        className={`w-full rounded-lg px-2.5 py-1.5 font-mono-num text-xs font-bold whitespace-nowrap transition-colors ${
                          isMax
                            ? 'cursor-default bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : canAfford
                              ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 hover:brightness-105'
                              : 'cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {isMax ? 'MAXED' : `Upgrade · $${cost}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: Signature Paint Bay & 3D Rig Accessories */}
          {activeTab === 'paintGear' && (
            <div className="cozy-scrollbar max-h-72 space-y-3 overflow-y-scroll pr-1">
              {/* Metallic Paints (Crate Unlocks OR Early Purchase with Snow Bucks!) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <Palette className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                    <span>Metallic Clearcoat Liveries (Buy Early or Win in Mystery Crates)</span>
                  </div>
                  <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                    {unlockedPaints.length}/{PAINT_LIVERIES.length} Owned
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {PAINT_LIVERIES.map((paint) => {
                    const isUnlocked = unlockedPaints.includes(paint.id);
                    const isEquipped = selectedPaint === paint.id;
                    const buyCost = PAINT_BUY_COST[paint.id] ?? 0;
                    const canBuyEarly = !isUnlocked && snowBucks >= buyCost;
                    const unlockLv = PAINT_HINT_LEVEL[paint.id];

                    return (
                      <button
                        key={paint.id}
                        type="button"
                        disabled={!isUnlocked && !canBuyEarly}
                        onClick={() => onSelectOrBuyPaint(paint.id)}
                        title={
                          isUnlocked
                            ? `Equip ${paint.name}`
                            : `Buy ${paint.name} early for $${buyCost} or unlock at Level ${unlockLv}`
                        }
                        className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                          isEquipped
                            ? 'border-cyan-500 bg-cyan-500/15 text-slate-900 shadow-sm dark:border-cyan-400 dark:text-slate-50'
                            : isUnlocked
                              ? 'border-slate-300 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                              : canBuyEarly
                                ? 'border-amber-400/70 bg-amber-50 text-amber-900 hover:brightness-105 dark:border-amber-500/50 dark:bg-amber-950/30 dark:text-amber-200'
                                : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-white shadow-sm dark:border-slate-700"
                          style={{ backgroundColor: paint.bodyHex }}
                        />
                        <span>{paint.name}</span>
                        {isEquipped ? (
                          <Check className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                        ) : !isUnlocked ? (
                          <span className="inline-flex items-center gap-1 font-mono-num text-[10px]">
                            <Lock className="h-2.5 w-2.5" />
                            ${buyCost}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3D Hardware Slots: Plow Blade Style, Roof/Bed Gear, Underglow */}
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                {/* Front Bumper & Splitter */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                  <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                    Front Bumper &amp; Splitter
                  </div>
                  <div className="space-y-1.5">
                    {BLADE_STYLES.map((b) => {
                      const owned = unlockedBladeStyles.includes(b.id);
                      const equipped = rigCustomization.bladeStyle === b.id;
                      const affordable = !owned && snowBucks >= b.cost;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          disabled={!owned && !affordable}
                          onClick={() => onSelectOrBuyBladeStyle(b.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                            equipped
                              ? 'border-cyan-500 bg-cyan-500/15 text-slate-900 dark:border-cyan-400 dark:text-slate-50'
                              : owned
                                ? 'border-slate-300 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                                : affordable
                                  ? 'border-amber-400/70 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200'
                                  : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-bold">{b.name}</div>
                            <div className="truncate text-[10px] opacity-80">{b.bonusLabel}</div>
                          </div>
                          <span className="shrink-0 font-mono-num text-[11px] font-bold">
                            {equipped ? 'Equipped' : owned ? 'Equip' : `$${b.cost}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Roof Lightbox & Gear */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                  <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                    Roof Lightbox &amp; Coastal Gear
                  </div>
                  <div className="space-y-1.5">
                    {ROOF_GEARS.map((g) => {
                      const owned = unlockedRoofGears.includes(g.id);
                      const equipped = rigCustomization.roofGear === g.id;
                      const affordable = !owned && snowBucks >= g.cost;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          disabled={!owned && !affordable}
                          onClick={() => onSelectOrBuyRoofGear(g.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                            equipped
                              ? 'border-cyan-500 bg-cyan-500/15 text-slate-900 dark:border-cyan-400 dark:text-slate-50'
                              : owned
                                ? 'border-slate-300 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                                : affordable
                                  ? 'border-amber-400/70 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200'
                                  : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-bold">{g.name}</div>
                            <div className="truncate text-[10px] opacity-80">{g.bonusLabel}</div>
                          </div>
                          <span className="shrink-0 font-mono-num text-[11px] font-bold">
                            {equipped ? 'Equipped' : owned ? 'Equip' : `$${g.cost}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Underbody Neon Trim */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                  <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                    Underbody Neon Lighting
                  </div>
                  <div className="space-y-1.5">
                    {UNDERGLOW_OPTIONS.map((u) => {
                      const owned = unlockedUnderglows.includes(u.id);
                      const equipped = rigCustomization.underglow === u.id;
                      const affordable = !owned && snowBucks >= u.cost;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          disabled={!owned && !affordable}
                          onClick={() => onSelectOrBuyUnderglow(u.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                            equipped
                              ? 'border-cyan-500 bg-cyan-500/15 text-slate-900 dark:border-cyan-400 dark:text-slate-50'
                              : owned
                                ? 'border-slate-300 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                                : affordable
                                  ? 'border-amber-400/70 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200'
                                  : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300 dark:border-slate-600"
                              style={{ backgroundColor: u.hex ?? '#334155' }}
                            />
                            <span className="truncate font-bold">{u.name}</span>
                          </div>
                          <span className="shrink-0 font-mono-num text-[11px] font-bold">
                            {equipped ? 'Active' : owned ? 'Equip' : `$${u.cost}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Drivetrain Calibration & Inspection Bay Controls */}
          {activeTab === 'tuningBay' && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/70 lg:col-span-7">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                  <span>Drivetrain Calibration (Free Gear Ratios)</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {DRIVE_TUNES.map((tune) => {
                    const active = rigCustomization.driveTune === tune.id;
                    return (
                      <button
                        key={tune.id}
                        type="button"
                        onClick={() => onSelectDriveTune(tune.id)}
                        className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                          active
                            ? 'border-cyan-500 bg-cyan-500/15 text-slate-900 shadow-xs dark:border-cyan-400 dark:text-slate-50'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        <div>
                          <div className="font-display text-xs font-bold">{tune.name}</div>
                          <p className="mt-1 text-[11px] leading-snug opacity-85">{tune.tagline}</p>
                        </div>
                        <div className="mt-2 font-mono-num text-[10px] font-bold text-teal-700 dark:text-teal-300">
                          {tune.statSummary}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/70 lg:col-span-5">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <Gauge className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                    <span>Inspection Bay Tests</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                    Test your HID neon beams, underglow intensity, dual bus air horn, and heavy
                    diesel-turbo spool before hitting Ocean Drive.
                  </p>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={onTestHornBeams}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-2.5 text-xs font-bold whitespace-nowrap text-slate-950 shadow-xs hover:brightness-105"
                  >
                    <Lightbulb className="h-4 w-4" />
                    <span>Air Horn &amp; Beams</span>
                  </button>
                  <button
                    type="button"
                    onClick={onTestEngineRev}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-400/70 bg-gradient-to-r from-teal-400 to-cyan-400 px-3 py-2.5 text-xs font-bold whitespace-nowrap text-slate-950 shadow-xs hover:brightness-105"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Rev Bus Diesel</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Footer Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onReturnTitle}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Title Menu</span>
              </button>

              {isPausedShift && onBackToPause && (
                <button
                  type="button"
                  onClick={onBackToPause}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
                >
                  <span>Pause Menu</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400 px-5 py-2.5 font-display text-sm font-bold whitespace-nowrap text-slate-950 shadow-lg hover:brightness-105"
            >
              {isPausedShift ? (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Resume Shift</span>
                </>
              ) : (
                <>
                  <span>
                    {canStartNextStage
                      ? `Launch Lv.${nextStageIndex + 1}: ${nextStageName}`
                      : `Replay Lv.${nextStageIndex + 1}: ${nextStageName}`}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
