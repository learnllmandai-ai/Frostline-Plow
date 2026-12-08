import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Settings } from 'lucide-react';
import { GameHud } from './components/GameHud';
import { GarageModal } from './components/GarageModal';
import { GeminiStudioPanel } from './components/GeminiStudioPanel';
import { InstructionsModal } from './components/InstructionsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { OnboardingScreen } from './components/OnboardingScreen';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { StageModal } from './components/StageModal';
import { TitleScreen } from './components/TitleScreen';
import { DriverProfile, googleSignIn, initAuth, logout } from './game/auth';
import { FrostlineEngine } from './game/engine';
import {
  DEFAULT_SETTINGS,
  DEFAULT_UPGRADES,
  buildLevelCrateReward,
  createDefaultSave,
  getUpgradeCost,
  getUpgradeDef,
  loadSaveData,
  saveSaveData,
} from './game/persistence';
import { STAGES } from './game/stages';
import {
  GameScreen,
  GameSettings,
  HudSnapshot,
  LeaderboardRegion,
  PaintLiveryId,
  SaveData,
  StageConfig,
  StageResult,
  UpgradeKey,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  stageIndex: 0,
  stageName: STAGES[0].name,
  stageSubtitle: STAGES[0].subtitle,
  clearedPct: 0,
  targetPct: STAGES[0].targetClearPct,
  snowBucks: 0,
  shiftEarnings: 0,
  shiftScore: 0,
  comboMultiplier: 1,
  comboTimerRatio: 0,
  turboMeter: 1,
  isBoosting: false,
  isDrifting: false,
  speedKmh: 0,
  timeOfDay: STAGES[0].startTimeOfDay,
  timePhase: 'Dawn',
  snowfallIntensity: STAGES[0].baseSnowfall,
  elapsedSec: 0,
  drivewaysCleared: 0,
  drivewaysTotal: 3,
  cameraView: 'normal',
  callouts: [],
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FrostlineEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [screen, setScreen] = useState<GameScreen>('onboarding');
  const [selectedStage, setSelectedStage] = useState<number>(0);
  const [customStage, setCustomStage] = useState<StageConfig | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [stageResult, setStageResult] = useState<StageResult | null>(null);
  const [studioOpen, setStudioOpen] = useState<boolean>(false);
  const [instructionsOpen, setInstructionsOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState<boolean>(false);
  const [leaderboardLevelIdx, setLeaderboardLevelIdx] = useState<number>(0);
  const [leaderboardHighlightId, setLeaderboardHighlightId] = useState<string | null>(null);
  const [lastRunIsPersonalBest, setLastRunIsPersonalBest] = useState<boolean>(false);
  const [pausedShiftActive, setPausedShiftActive] = useState<boolean>(false);

  const screenRef = useRef<GameScreen>(screen);
  screenRef.current = screen;

  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const selectedStageRef = useRef<number>(selectedStage);
  selectedStageRef.current = selectedStage;

  const instructionsOpenRef = useRef<boolean>(instructionsOpen);
  instructionsOpenRef.current = instructionsOpen;

  const settingsOpenRef = useRef<boolean>(settingsOpen);
  settingsOpenRef.current = settingsOpen;

  const leaderboardOpenRef = useRef<boolean>(leaderboardOpen);
  leaderboardOpenRef.current = leaderboardOpen;

  const pausedShiftActiveRef = useRef<boolean>(pausedShiftActive);
  pausedShiftActiveRef.current = pausedShiftActive;

  useEffect(() => {
    const unsubscribe = initAuth((profile) => {
      setDriver(profile);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    saveSaveData(save);
    engineRef.current?.setSnowBucks(save.snowBucks);
  }, [save]);

  useEffect(() => {
    document.documentElement.dataset.theme = save.settings.theme;
    engineRef.current?.applySettings(save.settings);
  }, [save.settings]);

  useEffect(() => {
    const effective =
      screen === 'onboarding'
        ? 'title'
        : (studioOpen || instructionsOpen || settingsOpen || leaderboardOpen) &&
            screen === 'playing'
          ? 'paused'
          : screen;
    engineRef.current?.setScreen(effective);
  }, [screen, studioOpen, instructionsOpen, settingsOpen, leaderboardOpen]);

  const handleStartShift = useCallback((stageIdx?: number) => {
    const idx = stageIdx ?? selectedStageRef.current;
    setSelectedStage(idx);
    setCustomStage(null);
    setStageResult(null);
    setStudioOpen(false);
    setPausedShiftActive(false);
    engineRef.current?.initAudioOnInteraction();
    engineRef.current?.loadStage(idx, true);
    setScreen('playing');
  }, []);

  const handleLaunchCustomStage = useCallback((stage: StageConfig) => {
    setCustomStage(stage);
    setStageResult(null);
    setStudioOpen(false);
    setPausedShiftActive(false);
    engineRef.current?.initAudioOnInteraction();
    engineRef.current?.loadCustomStage(stage, true);
    setScreen('playing');
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initial = saveRef.current;
    const engine = new FrostlineEngine(
      mount,
      initial.upgrades,
      initial.snowBucks,
      initial.muted,
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onStageComplete: (result) => {
          const currentSave = saveRef.current;
          if (result.isCustom) {
            setStageResult(result);
            setScreen('stageComplete');
            setSave((prev) => ({
              ...prev,
              snowBucks: prev.snowBucks + result.totalEarned,
            }));
            return;
          }

          const stageId = STAGES[result.stageIndex].id;
          const prevRec = currentSave.stageRecords[stageId];
          const prevBestMs =
            prevRec?.bestTimeMs ??
            (prevRec?.bestTimeSec ? prevRec.bestTimeSec * 1000 : undefined);
          const isPB = prevBestMs === undefined || result.clearTimeMs < prevBestMs;
          setLastRunIsPersonalBest(isPB);

          const crateReward = buildLevelCrateReward(
            result.stageIndex,
            currentSave.upgrades,
            currentSave.unlockedPaints,
            currentSave.claimedCrateLevels,
          );

          setStageResult({ ...result, crateReward });
          setScreen('stageComplete');

          if (crateReward.upgradeKey) {
            const nextUpgrades = {
              ...currentSave.upgrades,
              [crateReward.upgradeKey]: Math.min(
                4,
                (currentSave.upgrades[crateReward.upgradeKey] ?? 0) + 1,
              ),
            };
            engineRef.current?.applyUpgrades(nextUpgrades);
          }
          if (crateReward.paintId) {
            engineRef.current?.setPaintLivery(crateReward.paintId);
          }

          setSave((prev) => {
            const recBefore = prev.stageRecords[stageId];
            const bestMsBefore =
              recBefore?.bestTimeMs ??
              (recBefore?.bestTimeSec ? recBefore.bestTimeSec * 1000 : undefined);
            const nextUnlocked = Math.min(
              STAGES.length - 1,
              Math.max(prev.unlockedStageIndex, result.stageIndex + 1),
            );
            const nextUpgrades = crateReward.upgradeKey
              ? {
                  ...prev.upgrades,
                  [crateReward.upgradeKey]: Math.min(
                    4,
                    (prev.upgrades[crateReward.upgradeKey] ?? 0) + 1,
                  ),
                }
              : prev.upgrades;
            const nextPaints =
              crateReward.paintId && !prev.unlockedPaints.includes(crateReward.paintId)
                ? [...prev.unlockedPaints, crateReward.paintId]
                : prev.unlockedPaints;
            const nextSelectedPaint = crateReward.paintId ?? prev.selectedPaint;
            const nextClaimed =
              !crateReward.alreadyClaimed &&
              !prev.claimedCrateLevels.includes(crateReward.levelNumber)
                ? [...prev.claimedCrateLevels, crateReward.levelNumber]
                : prev.claimedCrateLevels;

            return {
              ...prev,
              snowBucks: prev.snowBucks + result.totalEarned + crateReward.bonusBucks,
              unlockedStageIndex: nextUnlocked,
              upgrades: nextUpgrades,
              unlockedPaints: nextPaints,
              selectedPaint: nextSelectedPaint,
              claimedCrateLevels: nextClaimed,
              stageRecords: {
                ...prev.stageRecords,
                [stageId]: {
                  bestScore: Math.max(recBefore?.bestScore ?? 0, result.shiftScore),
                  bestTimeSec: recBefore
                    ? Math.min(recBefore.bestTimeSec, result.elapsedSec)
                    : result.elapsedSec,
                  bestTimeMs:
                    bestMsBefore !== undefined
                      ? Math.min(bestMsBefore, result.clearTimeMs)
                      : result.clearTimeMs,
                  stars: Math.max(recBefore?.stars ?? 0, result.stars),
                  bestClearedPct: Math.max(recBefore?.bestClearedPct ?? 0, result.clearedPct),
                },
              },
            };
          });
        },
        onPauseRequested: () => {
          if (leaderboardOpenRef.current) {
            setLeaderboardOpen(false);
            return;
          }
          if (settingsOpenRef.current) {
            setSettingsOpen(false);
            return;
          }
          if (instructionsOpenRef.current) {
            setInstructionsOpen(false);
            return;
          }
          setStudioOpen(false);
          if (screenRef.current === 'playing') {
            setScreen('paused');
          } else if (screenRef.current === 'paused') {
            setPausedShiftActive(false);
            setScreen('playing');
          } else if (screenRef.current === 'garage' && pausedShiftActiveRef.current) {
            setScreen('paused');
          }
        },
        onMuteToggled: (muted) => {
          setSave((prev) => ({ ...prev, muted }));
        },
        onStartRequested: () => {
          if (screenRef.current === 'title') {
            handleStartShift(selectedStageRef.current);
          }
        },
        onCameraViewChanged: (view) => {
          setSave((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              cameraView: view,
            },
          }));
        },
      },
      initial.settings,
      initial.selectedPaint,
    );

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleStartShift]);

  const handleGoogleSignIn = async () => {
    engineRef.current?.initAudioOnInteraction();
    const res = await googleSignIn();
    setDriver(res.profile);
  };

  const handleSignOut = async () => {
    await logout();
    setDriver(null);
  };

  const handleSelectStage = (idx: number) => {
    setSelectedStage(idx);
    setCustomStage(null);
    engineRef.current?.loadStage(idx, false);
  };

  const handleToggleMute = () => {
    engineRef.current?.initAudioOnInteraction();
    setSave((prev) => {
      const nextMuted = !prev.muted;
      engineRef.current?.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  };

  const handleBuyUpgrade = (key: UpgradeKey) => {
    engineRef.current?.initAudioOnInteraction();
    const def = getUpgradeDef(key);
    const currentLevel = save.upgrades[key] ?? 0;
    if (currentLevel >= def.maxLevel) return;
    const cost = getUpgradeCost(def, currentLevel);
    const shiftAvailable = pausedShiftActive ? hud.shiftEarnings : 0;
    if (save.snowBucks + shiftAvailable < cost) return;

    const spendFromBank = Math.min(save.snowBucks, cost);
    const spendFromShift = cost - spendFromBank;
    if (spendFromShift > 0) {
      engineRef.current?.spendShiftEarnings(spendFromShift);
    }

    const nextUpgrades = {
      ...save.upgrades,
      [key]: currentLevel + 1,
    };
    setSave((prev) => ({
      ...prev,
      snowBucks: Math.max(0, prev.snowBucks - spendFromBank),
      upgrades: nextUpgrades,
    }));
    engineRef.current?.applyUpgrades(nextUpgrades);
  };

  const handleSelectPaint = (paintId: PaintLiveryId) => {
    if (!save.unlockedPaints.includes(paintId)) return;
    setSave((prev) => ({ ...prev, selectedPaint: paintId }));
    engineRef.current?.setPaintLivery(paintId);
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    setSave((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  };

  const handleSelectTimeOfDay = (timeOfDay: number) => {
    engineRef.current?.setTimeOfDay(timeOfDay);
  };

  const handleSelectRegion = useCallback((region: LeaderboardRegion) => {
    setSave((prev) => ({ ...prev, region }));
  }, []);

  const handleOpenLeaderboard = useCallback((levelIdx?: number) => {
    setLeaderboardLevelIdx(levelIdx ?? selectedStageRef.current);
    setLeaderboardOpen(true);
  }, []);

  const handleResetSave = () => {
    const fresh = createDefaultSave();
    setSave(fresh);
    setSelectedStage(0);
    setCustomStage(null);
    setStageResult(null);
    setPausedShiftActive(false);
    engineRef.current?.applyUpgrades(DEFAULT_UPGRADES);
    engineRef.current?.setPaintLivery('hearth-gold');
    engineRef.current?.applySettings(DEFAULT_SETTINGS);
    engineRef.current?.setMuted(false);
    engineRef.current?.setSnowBucks(0);
    engineRef.current?.loadStage(0, false);
    if (screen === 'playing' || screen === 'paused' || screen === 'stageComplete') {
      setScreen('title');
    }
    setSettingsOpen(false);
  };

  const nextStageIdx = stageResult
    ? stageResult.isFinalStage
      ? 0
      : stageResult.stageIndex + 1
    : Math.min(STAGES.length - 1, selectedStage);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      {/* Isolated Three.js WebGL Mount */}
      <div ref={canvasMountRef} className="fixed inset-0" />

      {/* Google OAuth Driver Onboarding Page (Always launches signed out) */}
      {screen === 'onboarding' && (
        <OnboardingScreen
          driver={driver}
          onGoogleSignIn={handleGoogleSignIn}
          onContinueAsGuest={() => {
            engineRef.current?.initAudioOnInteraction();
            setScreen('title');
          }}
          onEnterVillage={() => {
            engineRef.current?.initAudioOnInteraction();
            setScreen('title');
          }}
          onSignOut={handleSignOut}
        />
      )}

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          save={save}
          hud={hud}
          driver={driver}
          selectedStage={selectedStage}
          onSelectStage={handleSelectStage}
          onStartShift={() => handleStartShift(selectedStage)}
          onOpenGarage={() => {
            engineRef.current?.initAudioOnInteraction();
            setScreen('garage');
          }}
          onOpenLeaderboard={handleOpenLeaderboard}
          onOpenOnboarding={() => setScreen('onboarding')}
          onSignOut={() => void handleSignOut()}
          onToggleMute={handleToggleMute}
          onLaunchCustomStage={handleLaunchCustomStage}
        />
      )}

      {/* Active HUD */}
      {screen === 'playing' && (
        <GameHud
          hud={hud}
          muted={save.muted}
          speedUnit={save.settings.speedUnit}
          cameraView={save.settings.cameraView}
          onToggleMute={handleToggleMute}
          onPause={() => setScreen('paused')}
          onCycleTime={() => engineRef.current?.advanceTimeOfDayManual()}
          onSelectCameraView={(view) => handleUpdateSettings({ cameraView: view })}
          onCycleCameraView={() => {
            const next = engineRef.current?.cycleCameraView();
            if (next) {
              handleUpdateSettings({ cameraView: next });
            }
          }}
          onOpenGeminiStudio={() => setStudioOpen(true)}
        />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          stageName={hud.stageName}
          muted={save.muted}
          onResume={() => {
            setPausedShiftActive(false);
            setScreen('playing');
          }}
          onRestart={() => {
            if (customStage) {
              handleLaunchCustomStage(customStage);
            } else {
              handleStartShift(hud.stageIndex);
            }
          }}
          onOpenGarage={() => {
            setPausedShiftActive(true);
            setScreen('garage');
          }}
          onToggleMute={handleToggleMute}
          onQuitToTitle={() => {
            setPausedShiftActive(false);
            setCustomStage(null);
            engineRef.current?.loadStage(selectedStage, false);
            setScreen('title');
          }}
        />
      )}

      {/* Stage Complete Modal with Mystery Crate & Level 25 Feedback */}
      {screen === 'stageComplete' && stageResult && (
        <StageModal
          result={stageResult}
          driver={driver}
          playerRegion={save.region}
          paintId={save.selectedPaint}
          isNewPersonalBest={lastRunIsPersonalBest}
          onOpenGarage={() => {
            setPausedShiftActive(false);
            setScreen('garage');
          }}
          onOpenLeaderboard={(lvlIdx) => handleOpenLeaderboard(lvlIdx)}
          onEntrySubmitted={(entryId) => setLeaderboardHighlightId(entryId)}
          onNextStage={() => handleStartShift(nextStageIdx)}
          onReplay={() => {
            if (stageResult.isCustom && customStage) {
              handleLaunchCustomStage(customStage);
            } else {
              handleStartShift(stageResult.stageIndex);
            }
          }}
        />
      )}

      {/* Garage Upgrade Stop & Paint Shop */}
      {screen === 'garage' && (
        <GarageModal
          snowBucks={save.snowBucks + (pausedShiftActive ? hud.shiftEarnings : 0)}
          upgrades={save.upgrades}
          unlockedPaints={save.unlockedPaints}
          selectedPaint={save.selectedPaint}
          nextStageIndex={nextStageIdx}
          nextStageName={STAGES[nextStageIdx].name}
          canStartNextStage={nextStageIdx <= save.unlockedStageIndex}
          isPausedShift={pausedShiftActive}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectPaint={handleSelectPaint}
          onContinue={() => {
            if (pausedShiftActive) {
              setPausedShiftActive(false);
              setScreen('playing');
            } else {
              handleStartShift(nextStageIdx);
            }
          }}
          onBackToPause={() => setScreen('paused')}
          onReturnTitle={() => {
            setPausedShiftActive(false);
            setCustomStage(null);
            engineRef.current?.loadStage(selectedStage, false);
            setScreen('title');
          }}
        />
      )}

      {/* Slide-out Gemini Alpine Radio & Storm Architect Drawer during shifts */}
      {studioOpen && screen === 'playing' && (
        <GeminiStudioPanel
          hud={hud}
          isOverlay
          onClose={() => setStudioOpen(false)}
          onLaunchCustomStage={handleLaunchCustomStage}
        />
      )}

      {/* Bottom-Left Settings Button */}
      {!settingsOpen && !instructionsOpen && !studioOpen && !leaderboardOpen && (
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="fixed bottom-4 left-4 z-40 flex items-center gap-2.5 rounded-full border border-cyan-300/80 bg-white/94 px-5 py-3 font-display text-sm font-bold whitespace-nowrap text-slate-900 shadow-lg transition-colors hover:border-amber-400 dark:border-cyan-500/40 dark:bg-slate-900/92 dark:text-slate-100 dark:hover:text-amber-300"
          aria-label="Open settings"
        >
          <Settings className="h-4.5 w-4.5 text-teal-600 dark:text-teal-300" />
          <span>Settings</span>
        </button>
      )}

      {/* Bottom-Right Instructions Button */}
      {!instructionsOpen && !settingsOpen && !studioOpen && !leaderboardOpen && (
        <button
          type="button"
          onClick={() => setInstructionsOpen(true)}
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2.5 rounded-full border border-cyan-300/80 bg-white/94 px-5 py-3 font-display text-sm font-bold whitespace-nowrap text-slate-900 shadow-lg transition-colors hover:border-amber-400 dark:border-cyan-500/40 dark:bg-slate-900/92 dark:text-slate-100 dark:hover:text-amber-300"
          aria-label="Open game instructions"
        >
          <BookOpen className="h-4.5 w-4.5 text-amber-500 dark:text-amber-400" />
          <span>Instructions</span>
        </button>
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          save={save}
          driver={driver}
          timePhase={hud.timePhase}
          onClose={() => setSettingsOpen(false)}
          onToggleMute={handleToggleMute}
          onUpdateSettings={handleUpdateSettings}
          onSelectTimeOfDay={handleSelectTimeOfDay}
          onOpenOnboarding={() => setScreen('onboarding')}
          onSignOut={handleSignOut}
          onResetSave={handleResetSave}
          onSelectRegion={handleSelectRegion}
        />
      )}

      {/* Instructions Modal */}
      {instructionsOpen && (
        <InstructionsModal onClose={() => setInstructionsOpen(false)} />
      )}

      {/* Global & Regional Top 10 Leaderboard Modal */}
      {leaderboardOpen && (
        <LeaderboardModal
          initialLevelIndex={leaderboardLevelIdx}
          playerRegion={save.region}
          driver={driver}
          highlightEntryId={leaderboardHighlightId}
          onSelectRegion={handleSelectRegion}
          onClose={() => setLeaderboardOpen(false)}
        />
      )}
    </div>
  );
}
