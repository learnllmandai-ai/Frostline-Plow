import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Settings } from 'lucide-react';
import { GameHud } from './components/GameHud';
import { GarageModal } from './components/GarageModal';
import { GeminiStudioPanel } from './components/GeminiStudioPanel';
import { InstructionsModal } from './components/InstructionsModal';
import { OnboardingScreen } from './components/OnboardingScreen';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { StageModal } from './components/StageModal';
import { TitleScreen } from './components/TitleScreen';
import { DriverProfile, googleSignIn, initAuth, logout } from './game/auth';
import { FrostlineEngine } from './game/engine';
import {
  DEFAULT_UPGRADES,
  createDefaultSave,
  getUpgradeCost,
  getUpgradeDef,
  loadSaveData,
  saveSaveData,
} from './game/persistence';
import { STAGES } from './game/stages';
import {
  GameScreen,
  HudSnapshot,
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
    const effective =
      screen === 'onboarding'
        ? 'title'
        : (studioOpen || instructionsOpen || settingsOpen) && screen === 'playing'
          ? 'paused'
          : screen;
    engineRef.current?.setScreen(effective);
  }, [screen, studioOpen, instructionsOpen, settingsOpen]);

  const handleStartShift = useCallback((stageIdx?: number) => {
    const idx = stageIdx ?? selectedStageRef.current;
    setSelectedStage(idx);
    setCustomStage(null);
    setStageResult(null);
    setStudioOpen(false);
    engineRef.current?.initAudioOnInteraction();
    engineRef.current?.loadStage(idx, true);
    setScreen('playing');
  }, []);

  const handleLaunchCustomStage = useCallback((stage: StageConfig) => {
    setCustomStage(stage);
    setStageResult(null);
    setStudioOpen(false);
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
          setStageResult(result);
          setScreen('stageComplete');

          setSave((prev) => {
            if (result.isCustom) {
              return {
                ...prev,
                snowBucks: prev.snowBucks + result.totalEarned,
              };
            }
            const stageId = STAGES[result.stageIndex].id;
            const prevRec = prev.stageRecords[stageId];
            const nextUnlocked = Math.min(
              STAGES.length - 1,
              Math.max(prev.unlockedStageIndex, result.stageIndex + 1),
            );
            return {
              ...prev,
              snowBucks: prev.snowBucks + result.totalEarned,
              unlockedStageIndex: nextUnlocked,
              stageRecords: {
                ...prev.stageRecords,
                [stageId]: {
                  bestScore: Math.max(prevRec?.bestScore ?? 0, result.shiftScore),
                  bestTimeSec: prevRec
                    ? Math.min(prevRec.bestTimeSec, result.elapsedSec)
                    : result.elapsedSec,
                  stars: Math.max(prevRec?.stars ?? 0, result.stars),
                  bestClearedPct: Math.max(prevRec?.bestClearedPct ?? 0, result.clearedPct),
                },
              },
            };
          });
        },
        onPauseRequested: () => {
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
            setScreen('playing');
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
      },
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
    if (save.snowBucks < cost) return;

    const nextUpgrades = {
      ...save.upgrades,
      [key]: currentLevel + 1,
    };
    setSave((prev) => ({
      ...prev,
      snowBucks: prev.snowBucks - cost,
      upgrades: nextUpgrades,
    }));
    engineRef.current?.applyUpgrades(nextUpgrades);
  };

  const handleResetSave = () => {
    const fresh = createDefaultSave();
    setSave(fresh);
    setSelectedStage(0);
    setCustomStage(null);
    setStageResult(null);
    engineRef.current?.applyUpgrades(DEFAULT_UPGRADES);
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

      {/* Google OAuth Driver Onboarding Page */}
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
          onToggleMute={handleToggleMute}
          onPause={() => setScreen('paused')}
          onCycleTime={() => engineRef.current?.advanceTimeOfDayManual()}
          onOpenGeminiStudio={() => setStudioOpen(true)}
        />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          stageName={hud.stageName}
          muted={save.muted}
          onResume={() => setScreen('playing')}
          onRestart={() => {
            if (customStage) {
              handleLaunchCustomStage(customStage);
            } else {
              handleStartShift(hud.stageIndex);
            }
          }}
          onOpenGarage={() => setScreen('garage')}
          onToggleMute={handleToggleMute}
          onQuitToTitle={() => {
            setCustomStage(null);
            engineRef.current?.loadStage(selectedStage, false);
            setScreen('title');
          }}
        />
      )}

      {/* Stage Complete Modal */}
      {screen === 'stageComplete' && stageResult && (
        <StageModal
          result={stageResult}
          onOpenGarage={() => setScreen('garage')}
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

      {/* Garage Upgrade Stop */}
      {screen === 'garage' && (
        <GarageModal
          snowBucks={save.snowBucks}
          upgrades={save.upgrades}
          nextStageIndex={nextStageIdx}
          nextStageName={STAGES[nextStageIdx].name}
          canStartNextStage={nextStageIdx <= save.unlockedStageIndex}
          onBuyUpgrade={handleBuyUpgrade}
          onContinue={() => handleStartShift(nextStageIdx)}
          onReturnTitle={() => {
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
      {!settingsOpen && !instructionsOpen && !studioOpen && (
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="fixed bottom-4 left-4 z-40 flex items-center gap-2.5 rounded-full border border-slate-700/90 bg-slate-900/92 px-5 py-3 font-display text-sm font-bold text-slate-100 shadow-lg transition-colors hover:border-amber-400 hover:bg-slate-800 hover:text-amber-300"
          aria-label="Open settings"
        >
          <Settings className="h-4.5 w-4.5 text-amber-400" />
          <span>Settings</span>
        </button>
      )}

      {/* Bottom-Right Instructions Button */}
      {!instructionsOpen && !settingsOpen && !studioOpen && (
        <button
          type="button"
          onClick={() => setInstructionsOpen(true)}
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2.5 rounded-full border border-slate-700/90 bg-slate-900/92 px-5 py-3 font-display text-sm font-bold text-slate-100 shadow-lg transition-colors hover:border-amber-400 hover:bg-slate-800 hover:text-amber-300"
          aria-label="Open game instructions"
        >
          <BookOpen className="h-4.5 w-4.5 text-amber-400" />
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
          onCycleTime={() => engineRef.current?.advanceTimeOfDayManual()}
          onOpenOnboarding={() => setScreen('onboarding')}
          onSignOut={handleSignOut}
          onResetSave={handleResetSave}
        />
      )}

      {/* Instructions Modal */}
      {instructionsOpen && (
        <InstructionsModal onClose={() => setInstructionsOpen(false)} />
      )}
    </div>
  );
}
