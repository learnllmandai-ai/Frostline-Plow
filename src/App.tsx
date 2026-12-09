import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Settings } from 'lucide-react';
import { GameHud } from './components/GameHud';
import { GarageModal } from './components/GarageModal';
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
  BLADE_STYLES,
  DEFAULT_SETTINGS,
  DEFAULT_UPGRADES,
  PAINT_BUY_COST,
  ROOF_GEARS,
  SYNTHWAVE_RADIO_TRACKS,
  UNDERGLOW_OPTIONS,
  buildLevelCrateReward,
  createDefaultSave,
  createGuestSessionSave,
  getUpgradeCost,
  getUpgradeDef,
  saveUiPrefs,
} from './game/persistence';
import { STAGES } from './game/stages';
import { loadUserProgress, saveUserProgress } from './game/userProgress';
import {
  BladeStyleId,
  DriveTuneId,
  GameScreen,
  GameSettings,
  HudSnapshot,
  LeaderboardRegion,
  PaintLiveryId,
  RigCustomization,
  RoofGearId,
  SaveData,
  StageConfig,
  StageResult,
  UnderglowId,
  UpgradeKey,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  stageIndex: 0,
  stageName: STAGES[0].name,
  stageSubtitle: STAGES[0].subtitle,
  clearedPct: 0,
  targetPct: STAGES[0].targetClearPct,
  faresCompleted: 0,
  faresTarget: STAGES[0].requiredFares,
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
  timePhase: 'Miami Dawn',
  snowfallIntensity: STAGES[0].baseSnowfall,
  elapsedSec: 0,
  levelTimeLimitSec: STAGES[0].timeLimitSec,
  levelRemainingSec: STAGES[0].timeLimitSec,
  drivewaysCleared: 0,
  drivewaysTotal: STAGES[0].requiredFares,
  nearbyFareOffer: null,
  activeTrip: null,
  policeCallRemainingSec: null,
  policeChaseActive: false,
  policeChaseRemainingSec: null,
  policeStandingDown: false,
  policeDistanceMeters: null,
  miniMap: {
    playerX: STAGES[0].spawn.x,
    playerZ: STAGES[0].spawn.z,
    playerHeading: STAGES[0].spawn.heading,
    roads: STAGES[0].roads,
    beacons: [],
  },
  cameraView: 'chase',
  radioEnabled: DEFAULT_SETTINGS.radioEnabled,
  radioTrackIndex: DEFAULT_SETTINGS.radioTrackIndex,
  radioStationLabel: `${SYNTHWAVE_RADIO_TRACKS[0].stationName} · ${SYNTHWAVE_RADIO_TRACKS[0].frequency}`,
  radioTrackTitle: SYNTHWAVE_RADIO_TRACKS[0].title,
  djAnnouncement: null,
  callouts: [],
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FrostlineEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => createGuestSessionSave());
  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [progressLoading, setProgressLoading] = useState<boolean>(false);
  const [screen, setScreen] = useState<GameScreen>('onboarding');
  const [selectedStage, setSelectedStage] = useState<number>(0);
  const [customStage, setCustomStage] = useState<StageConfig | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [stageResult, setStageResult] = useState<StageResult | null>(null);
  const [instructionsOpen, setInstructionsOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState<boolean>(false);
  const [leaderboardLevelIdx, setLeaderboardLevelIdx] = useState<number>(0);
  const [leaderboardHighlightId, setLeaderboardHighlightId] = useState<string | null>(null);
  const [lastRunIsPersonalBest, setLastRunIsPersonalBest] = useState<boolean>(false);
  const [pausedShiftActive, setPausedShiftActive] = useState<boolean>(false);
  const [levelExpired, setLevelExpired] = useState<boolean>(false);
  const [apprehended, setApprehended] = useState<boolean>(false);

  const screenRef = useRef<GameScreen>(screen);
  screenRef.current = screen;

  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const driverRef = useRef<DriverProfile | null>(driver);
  driverRef.current = driver;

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

  const levelExpiredRef = useRef<boolean>(levelExpired);
  levelExpiredRef.current = levelExpired;

  const apprehendedRef = useRef<boolean>(apprehended);
  apprehendedRef.current = apprehended;

  const hydratedUidRef = useRef<string | null>(null);
  const prevUidRef = useRef<string | null>(null);
  const skipCloudSaveRef = useRef<boolean>(false);
  const cloudSaveTimerRef = useRef<number | null>(null);
  const guestFinishedCampaignRef = useRef<boolean>(false);

  const syncEngineWithSave = useCallback(
    (targetSave: SaveData, stageIdx: number, reloadStage = true) => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.applyUpgrades(targetSave.upgrades);
      eng.setPaintLivery(targetSave.selectedPaint, false);
      eng.setRigCustomization(
        {
          bladeStyle: targetSave.selectedBladeStyle,
          roofGear: targetSave.selectedRoofGear,
          underglow: targetSave.selectedUnderglow,
          driveTune: targetSave.driveTune,
        },
        false,
      );
      eng.applySettings(targetSave.settings);
      eng.setMuted(targetSave.muted);
      eng.setSnowBucks(targetSave.snowBucks);
      if (reloadStage) {
        eng.loadStage(stageIdx, false);
      }
    },
    [],
  );

  const resetGuestCampaign = useCallback(
    (startPlayingImmediately = false) => {
      guestFinishedCampaignRef.current = false;
      const fresh = createGuestSessionSave();
      setSave(fresh);
      setSelectedStage(0);
      setCustomStage(null);
      setStageResult(null);
      setPausedShiftActive(false);
      setLevelExpired(false);
      setApprehended(false);
      syncEngineWithSave(fresh, 0, !startPlayingImmediately);
      if (startPlayingImmediately) {
        engineRef.current?.initAudioOnInteraction();
        engineRef.current?.loadStage(0, true);
        setScreen('playing');
      }
    },
    [syncEngineWithSave],
  );

  useEffect(() => {
    const unsubscribe = initAuth((profile) => {
      setDriver(profile);
    });
    return unsubscribe;
  }, []);

  // Load isolated Firestore progress per signed-in user; reset cleanly on sign-out to Guest (0-25)
  useEffect(() => {
    if (cloudSaveTimerRef.current !== null) {
      window.clearTimeout(cloudSaveTimerRef.current);
      cloudSaveTimerRef.current = null;
    }

    const uid = driver && driver.emailVerified ? driver.uid : null;
    const prevUid = prevUidRef.current;
    prevUidRef.current = uid;

    if (!uid) {
      hydratedUidRef.current = null;
      setProgressLoading(false);
      if (prevUid !== null) {
        resetGuestCampaign(false);
      }
      return;
    }

    let cancelled = false;
    setProgressLoading(true);
    hydratedUidRef.current = null;

    void loadUserProgress(uid)
      .then(async ({ save: loadedSave, existed }) => {
        if (cancelled) return;
        let nextSave = loadedSave;
        if (!existed) {
          // Brand-new signed-in user starts at Level 1 (0/25 cleared) with their own separate record
          nextSave = {
            ...createDefaultSave(),
            muted: saveRef.current.muted,
            region: saveRef.current.region,
            settings: {
              ...DEFAULT_SETTINGS,
              theme: saveRef.current.settings.theme,
              speedUnit: saveRef.current.settings.speedUnit,
            },
          };
          await saveUserProgress(uid, nextSave);
          if (cancelled) return;
        }
        const targetStage = Math.max(
          0,
          Math.min(STAGES.length - 1, nextSave.unlockedStageIndex),
        );
        guestFinishedCampaignRef.current = false;
        skipCloudSaveRef.current = true;
        hydratedUidRef.current = uid;
        setSave(nextSave);
        setSelectedStage(targetStage);
        setCustomStage(null);
        setStageResult(null);
        setPausedShiftActive(false);
        setLevelExpired(false);
        setApprehended(false);
        syncEngineWithSave(nextSave, targetStage, screenRef.current !== 'playing');
      })
      .catch((err) => {
        console.error('Failed to load user campaign progress:', err);
      })
      .finally(() => {
        if (!cancelled) {
          setProgressLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [driver, resetGuestCampaign, syncEngineWithSave]);

  // Persist UI-only preferences locally and sync full campaign progress to Firestore ONLY for signed-in users
  useEffect(() => {
    saveUiPrefs(save);
    engineRef.current?.setSnowBucks(save.snowBucks);

    if (skipCloudSaveRef.current) {
      skipCloudSaveRef.current = false;
      return;
    }

    const uid = driver?.emailVerified ? driver.uid : null;
    if (!uid || hydratedUidRef.current !== uid || progressLoading) {
      return;
    }

    if (cloudSaveTimerRef.current !== null) {
      window.clearTimeout(cloudSaveTimerRef.current);
    }
    cloudSaveTimerRef.current = window.setTimeout(() => {
      cloudSaveTimerRef.current = null;
      void saveUserProgress(uid, save).catch((err) => {
        console.error('Failed to save user campaign progress:', err);
      });
    }, 450);

    return () => {
      if (cloudSaveTimerRef.current !== null) {
        window.clearTimeout(cloudSaveTimerRef.current);
        cloudSaveTimerRef.current = null;
      }
    };
  }, [save, driver, progressLoading]);

  useEffect(() => {
    document.documentElement.dataset.theme = save.settings.theme;
    engineRef.current?.applySettings(save.settings);
  }, [save.settings]);

  useEffect(() => {
    const effective =
      screen === 'onboarding'
        ? 'title'
        : (instructionsOpen || settingsOpen || leaderboardOpen) &&
            screen === 'playing'
          ? 'paused'
          : screen;
    engineRef.current?.setScreen(effective);
  }, [screen, instructionsOpen, settingsOpen, leaderboardOpen]);

  const handleStartShift = useCallback((stageIdx?: number) => {
    const idx = stageIdx ?? selectedStageRef.current;
    setSelectedStage(idx);
    setCustomStage(null);
    setStageResult(null);
    setPausedShiftActive(false);
    setLevelExpired(false);
    setApprehended(false);
    engineRef.current?.initAudioOnInteraction();
    engineRef.current?.loadStage(idx, true);
    setScreen('playing');
  }, []);

  const handleLaunchCustomStage = useCallback((stage: StageConfig) => {
    setCustomStage(stage);
    setStageResult(null);
    setPausedShiftActive(false);
    setLevelExpired(false);
    setApprehended(false);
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

          if (!driverRef.current && result.isFinalStage) {
            guestFinishedCampaignRef.current = true;
          }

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
          if (screenRef.current === 'playing') {
            setScreen('paused');
          } else if (
            screenRef.current === 'paused' &&
            !levelExpiredRef.current &&
            !apprehendedRef.current
          ) {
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
        onRadioChanged: (enabled, trackIndex) => {
          setSave((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              radioEnabled: enabled,
              radioTrackIndex: trackIndex,
            },
          }));
        },
        onLevelTimeExpired: () => {
          setLevelExpired(true);
          setScreen('paused');
        },
        onApprehended: () => {
          setApprehended(true);
          setScreen('paused');
        },
      },
      initial.settings,
      initial.selectedPaint,
      {
        bladeStyle: initial.selectedBladeStyle,
        roofGear: initial.selectedRoofGear,
        underglow: initial.selectedUnderglow,
        driveTune: initial.driveTune,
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
    if (cloudSaveTimerRef.current !== null) {
      window.clearTimeout(cloudSaveTimerRef.current);
      cloudSaveTimerRef.current = null;
      const uid = driverRef.current?.emailVerified ? driverRef.current.uid : null;
      if (uid && hydratedUidRef.current === uid) {
        await saveUserProgress(uid, saveRef.current).catch(() => undefined);
      }
    }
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

  const spendGarageFunds = (cost: number): boolean => {
    if (cost <= 0) return true;
    const shiftAvailable = pausedShiftActive ? hud.shiftEarnings : 0;
    if (save.snowBucks + shiftAvailable < cost) return false;
    const spendFromBank = Math.min(save.snowBucks, cost);
    const spendFromShift = cost - spendFromBank;
    if (spendFromShift > 0) {
      engineRef.current?.spendShiftEarnings(spendFromShift);
    }
    if (spendFromBank > 0) {
      setSave((prev) => ({
        ...prev,
        snowBucks: Math.max(0, prev.snowBucks - spendFromBank),
      }));
    }
    return true;
  };

  const handleSelectOrBuyPaint = (paintId: PaintLiveryId) => {
    engineRef.current?.initAudioOnInteraction();
    if (save.unlockedPaints.includes(paintId)) {
      setSave((prev) => ({ ...prev, selectedPaint: paintId }));
      engineRef.current?.setPaintLivery(paintId, false);
      return;
    }
    const cost = PAINT_BUY_COST[paintId] ?? 0;
    if (!spendGarageFunds(cost)) return;
    setSave((prev) => ({
      ...prev,
      unlockedPaints: prev.unlockedPaints.includes(paintId)
        ? prev.unlockedPaints
        : [...prev.unlockedPaints, paintId],
      selectedPaint: paintId,
    }));
    engineRef.current?.setPaintLivery(paintId, true);
  };

  const applyRigUpdate = (patch: Partial<RigCustomization>, playSound: boolean) => {
    const nextRig: RigCustomization = {
      bladeStyle: patch.bladeStyle ?? save.selectedBladeStyle,
      roofGear: patch.roofGear ?? save.selectedRoofGear,
      underglow: patch.underglow ?? save.selectedUnderglow,
      driveTune: patch.driveTune ?? save.driveTune,
    };
    engineRef.current?.setRigCustomization(nextRig, playSound);
  };

  const handleSelectOrBuyBladeStyle = (id: BladeStyleId) => {
    engineRef.current?.initAudioOnInteraction();
    const owned = save.unlockedBladeStyles.includes(id);
    if (!owned) {
      const cost = BLADE_STYLES.find((b) => b.id === id)?.cost ?? 0;
      if (!spendGarageFunds(cost)) return;
    }
    setSave((prev) => ({
      ...prev,
      unlockedBladeStyles: owned ? prev.unlockedBladeStyles : [...prev.unlockedBladeStyles, id],
      selectedBladeStyle: id,
    }));
    applyRigUpdate({ bladeStyle: id }, !owned);
  };

  const handleSelectOrBuyRoofGear = (id: RoofGearId) => {
    engineRef.current?.initAudioOnInteraction();
    const owned = save.unlockedRoofGears.includes(id);
    if (!owned) {
      const cost = ROOF_GEARS.find((g) => g.id === id)?.cost ?? 0;
      if (!spendGarageFunds(cost)) return;
    }
    setSave((prev) => ({
      ...prev,
      unlockedRoofGears: owned ? prev.unlockedRoofGears : [...prev.unlockedRoofGears, id],
      selectedRoofGear: id,
    }));
    applyRigUpdate({ roofGear: id }, !owned);
  };

  const handleSelectOrBuyUnderglow = (id: UnderglowId) => {
    engineRef.current?.initAudioOnInteraction();
    const owned = save.unlockedUnderglows.includes(id);
    if (!owned) {
      const cost = UNDERGLOW_OPTIONS.find((u) => u.id === id)?.cost ?? 0;
      if (!spendGarageFunds(cost)) return;
    }
    setSave((prev) => ({
      ...prev,
      unlockedUnderglows: owned ? prev.unlockedUnderglows : [...prev.unlockedUnderglows, id],
      selectedUnderglow: id,
    }));
    applyRigUpdate({ underglow: id }, !owned);
  };

  const handleSelectDriveTune = (id: DriveTuneId) => {
    engineRef.current?.initAudioOnInteraction();
    setSave((prev) => ({ ...prev, driveTune: id }));
    applyRigUpdate({ driveTune: id }, true);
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
    guestFinishedCampaignRef.current = false;
    const fresh = createDefaultSave();
    setSave(fresh);
    setSelectedStage(0);
    setCustomStage(null);
    setStageResult(null);
    setPausedShiftActive(false);
    engineRef.current?.applyUpgrades(DEFAULT_UPGRADES);
    engineRef.current?.setPaintLivery('hearth-gold');
    engineRef.current?.setRigCustomization(
      { bladeStyle: 'v-blade', roofGear: 'none', underglow: 'off', driveTune: 'balanced' },
      false,
    );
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
          progressLoading={progressLoading}
          onGoogleSignIn={handleGoogleSignIn}
          onContinueAsGuest={() => {
            engineRef.current?.initAudioOnInteraction();
            if (!driver) {
              resetGuestCampaign(false);
            }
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
          onInvitePassenger={() => {
            engineRef.current?.inviteNearbyPassenger();
          }}
          onHonkHorn={() => {
            engineRef.current?.honkHorn();
          }}
          onToggleRadio={() => {
            engineRef.current?.toggleRadio();
          }}
          onCycleRadioTrack={(delta) => {
            engineRef.current?.cycleRadioTrack(delta);
          }}
          onSelectRadioTrack={(index) => {
            engineRef.current?.setRadioTrack(index);
          }}
        />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          stageName={hud.stageName}
          muted={save.muted}
          levelExpired={levelExpired}
          apprehended={apprehended}
          levelRemainingSec={hud.levelRemainingSec}
          faresCompleted={hud.faresCompleted}
          faresTarget={hud.faresTarget}
          onResume={() => {
            if (levelExpired || apprehended) return;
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
            setLevelExpired(false);
            setApprehended(false);
            setCustomStage(null);
            if (!driver && guestFinishedCampaignRef.current) {
              resetGuestCampaign(false);
            } else {
              engineRef.current?.loadStage(selectedStage, false);
            }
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
          onNextStage={() => {
            if (!driver && stageResult.isFinalStage) {
              resetGuestCampaign(true);
            } else {
              handleStartShift(nextStageIdx);
            }
          }}
          onReplay={() => {
            if (stageResult.isCustom && customStage) {
              handleLaunchCustomStage(customStage);
            } else if (!driver && stageResult.isFinalStage) {
              resetGuestCampaign(true);
            } else {
              handleStartShift(stageResult.stageIndex);
            }
          }}
        />
      )}

      {/* Garage Upgrade Stop & Custom Workshop */}
      {screen === 'garage' && (
        <GarageModal
          snowBucks={save.snowBucks + (pausedShiftActive ? hud.shiftEarnings : 0)}
          upgrades={save.upgrades}
          unlockedPaints={save.unlockedPaints}
          selectedPaint={save.selectedPaint}
          unlockedBladeStyles={save.unlockedBladeStyles}
          unlockedRoofGears={save.unlockedRoofGears}
          unlockedUnderglows={save.unlockedUnderglows}
          rigCustomization={{
            bladeStyle: save.selectedBladeStyle,
            roofGear: save.selectedRoofGear,
            underglow: save.selectedUnderglow,
            driveTune: save.driveTune,
          }}
          speedUnit={save.settings.speedUnit}
          nextStageIndex={nextStageIdx}
          nextStageName={STAGES[nextStageIdx].name}
          canStartNextStage={nextStageIdx <= save.unlockedStageIndex}
          isPausedShift={pausedShiftActive}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectOrBuyPaint={handleSelectOrBuyPaint}
          onSelectOrBuyBladeStyle={handleSelectOrBuyBladeStyle}
          onSelectOrBuyRoofGear={handleSelectOrBuyRoofGear}
          onSelectOrBuyUnderglow={handleSelectOrBuyUnderglow}
          onSelectDriveTune={handleSelectDriveTune}
          onRotateTurntable={(delta) => engineRef.current?.rotateGarageTurntable(delta)}
          onToggleAutoSpin={(enabled) => engineRef.current?.setGarageAutoSpin(enabled)}
          onTestHornBeams={() => engineRef.current?.triggerGarageHornAndBeamTest()}
          onTestEngineRev={() => engineRef.current?.triggerGarageEngineRev()}
          onContinue={() => {
            if (pausedShiftActive) {
              setPausedShiftActive(false);
              setScreen('playing');
            } else if (!driver && guestFinishedCampaignRef.current) {
              resetGuestCampaign(true);
            } else {
              handleStartShift(nextStageIdx);
            }
          }}
          onBackToPause={() => setScreen('paused')}
          onReturnTitle={() => {
            setPausedShiftActive(false);
            setCustomStage(null);
            if (!driver && guestFinishedCampaignRef.current) {
              resetGuestCampaign(false);
            } else {
              engineRef.current?.loadStage(selectedStage, false);
            }
            setScreen('title');
          }}
        />
      )}

      {/* Bottom-Left Settings Button */}
      {!settingsOpen && !instructionsOpen && !leaderboardOpen && (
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
      {!instructionsOpen && !settingsOpen && !leaderboardOpen && (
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
