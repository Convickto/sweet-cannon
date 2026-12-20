/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementToast } from './components/AchievementToast';
import { AchievementsModal } from './components/AchievementsModal';
import { ArsenalModal } from './components/ArsenalModal';
import { BuildingUpgradeModal } from './components/BuildingUpgradeModal';
import { DialogueBox } from './components/DialogueBox';
import {
  GameBottomDock,
  GameTopBar,
  PlayfieldAlerts,
  PlayfieldGuideStrip,
} from './components/GameHud';
import { HowToPlayModal } from './components/HowToPlayModal';
import { MeltTransition } from './components/MeltTransition';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ResultModal } from './components/ResultModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { SplashScreen } from './components/SplashScreen';
import { StoryModal } from './components/StoryModal';
import { TownHomeScreen } from './components/TownHomeScreen';
import { WorldMapModal } from './components/WorldMapModal';
import { audioEngine } from './game/audio';
import { BALANCE } from './game/balance';
import { STAGES } from './game/catalog';
import type { BattleSpeechRenderView } from './game/renderers/renderTypes';
import { SweetCannonEngine } from './game/engine';
import { gameBus } from './game/eventBus';
import {
  applyRunEndToSave,
  buyEvolutionNode,
  claimAchievementReward,
  claimDailyReward,
  claimMissionReward,
  claimStarMilestone,
  claimWorldMastery,
  createDefaultSave,
  equipCandySlot,
  purchaseCrystalShopItem,
  purchaseShopItem,
  unlockCandy,
  unlockOrEquipSpecialization,
} from './game/progression';
import { cycleHeroControlMode } from './game/rules';
import {
  getMuteFlag,
  loadSaveData,
  resetProgressData,
  saveProgressData,
  setMuteFlag,
} from './game/storage';
import {
  getBuildingForEvolutionNode,
  getBuildingProgress,
  getBuildingStageLabel,
  type TownBuildingId,
} from './game/town';
import type {
  AccessibilitySettings,
  AchievementDef,
  BoostId,
  CandyId,
  DialogueSequence,
  DifficultyMode,
  GameScreenState,
  MechanicTipDef,
  OnboardingCue,
  RunEndSummary,
  RunHudSnapshot,
  SaveProgressData,
  SkinId,
  SpecializationId,
} from './game/types';

type ActiveModal =
  | 'none'
  | 'worlds'
  | 'castle'
  | 'hero'
  | 'arsenal'
  | 'shop'
  | 'achievements'
  | 'story'
  | 'howtoplay'
  | 'settings';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SweetCannonEngine | null>(null);

  const [save, setSave] = useState<SaveProgressData>(() => createDefaultSave());
  const saveRef = useRef<SaveProgressData>(save);
  saveRef.current = save;

  const [screenState, setScreenState] = useState<GameScreenState>(() => {
    const isAutostart = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1';
    return isAutostart ? 'playing' : 'boot';
  });
  const screenStateRef = useRef<GameScreenState>(screenState);
  screenStateRef.current = screenState;

  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const activeModalRef = useRef<ActiveModal>(activeModal);
  activeModalRef.current = activeModal;

  const [selectedStageId, setSelectedStageId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const stageParam = new URLSearchParams(window.location.search).get('stage');
      if (stageParam && STAGES.some((s) => s.id === stageParam)) {
        return stageParam;
      }
    }
    return '1-1';
  });
  const selectedStageRef = useRef<string>(selectedStageId);
  selectedStageRef.current = selectedStageId;

  const [mode, setMode] = useState<DifficultyMode>(() => {
    if (typeof window !== 'undefined') {
      const mp = new URLSearchParams(window.location.search).get('mode');
      if (mp === 'sweet' || mp === 'bitter' || mp === 'acidic' || mp === 'nightmare') {
        return mp;
      }
    }
    return 'sweet';
  });
  const modeRef = useRef<DifficultyMode>(mode);
  modeRef.current = mode;

  const [hud, setHud] = useState<RunHudSnapshot | null>(null);
  const [idleFade, setIdleFade] = useState(false);
  const [runSummary, setRunSummary] = useState<RunEndSummary | null>(null);
  const [toastQueue, setToastQueue] = useState<AchievementDef[]>([]);
  const [muted, setMuted] = useState<boolean>(() => getMuteFlag());
  const [meltActive, setMeltActive] = useState(false);
  const [caption, setCaption] = useState<string | null>(null);
  const [dailyNotice, setDailyNotice] = useState<string | null>(null);
  const [stageUpBuildingId, setStageUpBuildingId] = useState<TownBuildingId | null>(null);
  const [onboardingCue, setOnboardingCue] = useState<OnboardingCue | null>(null);
  const [activeTip, setActiveTip] = useState<MechanicTipDef | null>(null);
  const [pausedForTip, setPausedForTip] = useState(false);
  const [activeDialogue, setActiveDialogue] = useState<DialogueSequence | null>(null);
  const activeDialogueRef = useRef<DialogueSequence | null>(null);
  activeDialogueRef.current = activeDialogue;
  const meltTimersRef = useRef<number[]>([]);
  const meltActiveRef = useRef(false);
  const hasExitedBootRef = useRef(false);

  const persistSave = useCallback((next: SaveProgressData) => {
    setSave(next);
    saveRef.current = next;
    engineRef.current?.updateSave(next);
    void saveProgressData(next);
  }, []);

  const clearMeltTimers = useCallback(() => {
    for (const id of meltTimersRef.current) {
      window.clearTimeout(id);
    }
    meltTimersRef.current = [];
  }, []);

  const triggerMeltTransition = useCallback((fn: () => void) => {
    if (saveRef.current.settings.reduceMotion) {
      fn();
      return;
    }
    if (meltActiveRef.current) {
      return;
    }
    clearMeltTimers();
    meltActiveRef.current = true;
    setMeltActive(true);
    meltTimersRef.current.push(
      window.setTimeout(() => fn(), 315),
      window.setTimeout(() => {
        meltActiveRef.current = false;
        setMeltActive(false);
        meltTimersRef.current = [];
      }, 670)
    );
  }, [clearMeltTimers]);

  const startStageRun = useCallback((stageId: string, difficulty: DifficultyMode, options?: { skipStartDialogue?: boolean }) => {
    audioEngine.unlock();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setActiveModal('none');
    setActiveDialogue(null);
    setRunSummary(null);
    setSelectedStageId(stageId);
    setMode(difficulty);
    engineRef.current?.startRun(stageId, difficulty, options);
    canvasRef.current?.focus();
  }, []);

  // Mount Canvas Engine once
  useEffect(() => {
    let mounted = true;
    const isAutostart = new URLSearchParams(window.location.search).get('autostart') === '1';

    audioEngine.setMuted(getMuteFlag());

    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SweetCannonEngine(canvas, saveRef.current, (summary, broccoliKills, bestStreak) => {
      const prevLevel = saveRef.current.level;
      const result = applyRunEndToSave(saveRef.current, {
        summary,
        broccoliKillsInRun: broccoliKills,
        bestFunnelStreakInRun: bestStreak,
      });
      persistSave(result.save);

      const enrichedSummary: RunEndSummary = {
        ...summary,
        newlyUnlockedCandies: result.newlyUnlockedCandies,
        leveledUp: result.save.level > prevLevel,
        newLevel: result.save.level,
      };
      setRunSummary(enrichedSummary);

      if (result.unlockedAchievements.length > 0) {
        audioEngine.playUnlock();
        setToastQueue((q) => [...q, ...result.unlockedAchievements]);
      }
    });
    engineRef.current = engine;

    const unsubState = gameBus.on('state:changed', (nextState) => {
      setScreenState(nextState);
      if (nextState === 'title') {
        setActiveDialogue(null);
      } else if (nextState === 'paused') {
        setActiveDialogue((cur) => (cur && cur.blocking ? cur : null));
      }
    });
    const unsubHud = gameBus.on('hud:update', (snap) => {
      setHud(snap);
      setIdleFade(engine.isHudIdle());
    });
    const unsubCaption = gameBus.on('audio:caption', ({ text }) => {
      setCaption(text);
    });
    const unsubDialogue = gameBus.on('story:dialogue', (sequence) => {
      setActiveDialogue((cur) => {
        if (cur && cur.blocking && !sequence.blocking) {
          return cur;
        }
        return sequence;
      });
    });
    const unsubOnboarding = gameBus.on('onboarding:update', (payload) => {
      setOnboardingCue(payload.cue);
      setActiveTip(payload.tip);
      setPausedForTip(Boolean(payload.pausedForTip));
      const cur = saveRef.current;
      const needsComplete = payload.completedNow && !cur.onboardingCompleted;
      const needsTipSave = Boolean(payload.seenTipId && !cur.seenTips?.[payload.seenTipId]);
      if (needsComplete || needsTipSave) {
        persistSave({
          ...cur,
          onboardingCompleted: cur.onboardingCompleted || payload.completedNow,
          seenTips: payload.seenTipId
            ? { ...(cur.seenTips ?? {}), [payload.seenTipId]: true }
            : cur.seenTips,
        });
      }
    });
    const unsubSettingsPatch = gameBus.on('settings:patch', (patch) => {
      const cur = saveRef.current;
      persistSave({
        ...cur,
        settings: { ...cur.settings, ...patch },
      });
    });

    void loadSaveData().then((loaded) => {
      if (!mounted) return;
      persistSave(loaded);
      const params = new URLSearchParams(window.location.search);
      const stageParam = params.get('stage');
      const isStoryParam = params.get('story') === '1';
      if (stageParam && STAGES.some((s) => s.id === stageParam)) {
        setSelectedStageId(stageParam);
      } else {
        const latestUnlocked = STAGES.find((s) => s.order === loaded.highestStageOrderUnlocked);
        if (latestUnlocked) {
          setSelectedStageId(latestUnlocked.id);
        }
      }
      if (isAutostart) {
        hasExitedBootRef.current = true;
        engine.startRun(
          stageParam && STAGES.some((s) => s.id === stageParam) ? stageParam : '1-1',
          modeRef.current,
          { skipStartDialogue: !isStoryParam }
        );
      } else if (!hasExitedBootRef.current && screenStateRef.current === 'boot') {
        document.body.dataset.state = 'boot';
      }
    });

    return () => {
      mounted = false;
      meltActiveRef.current = false;
      clearMeltTimers();
      unsubState();
      unsubHud();
      unsubCaption();
      unsubDialogue();
      unsubOnboarding();
      unsubSettingsPatch();
      engine.destroy();
      engineRef.current = null;
    };
  }, [clearMeltTimers, persistSave]);

  // Clear visual caption quickly
  useEffect(() => {
    if (!caption) return;
    const t = window.setTimeout(() => setCaption(null), 1000);
    return () => window.clearTimeout(t);
  }, [caption]);

  // Clear daily notice banner quickly
  useEffect(() => {
    if (!dailyNotice) return;
    const t = window.setTimeout(() => setDailyNotice(null), 2400);
    return () => window.clearTimeout(t);
  }, [dailyNotice]);

  useEffect(() => {
    if (!stageUpBuildingId) return;
    const t = window.setTimeout(() => setStageUpBuildingId(null), 2600);
    return () => window.clearTimeout(t);
  }, [stageUpBuildingId]);

  useEffect(() => {
    engineRef.current?.setModalPaused(activeModal !== 'none');
  }, [activeModal]);

  // Global keyboard shortcuts (Title Enter/Space start, Playing P/Esc pause, M mute, R restart)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const state = screenStateRef.current;
      const modal = activeModalRef.current;
      const dialogueBlocking = Boolean(activeDialogueRef.current?.blocking);

      if (dialogueBlocking) {
        return;
      }

      if (state === 'title' && modal === 'none' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startStageRun(selectedStageRef.current, modeRef.current);
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (modal !== 'none') {
          setActiveModal('none');
          return;
        }
        if (state === 'playing') {
          engineRef.current?.setState('paused');
        } else if (state === 'paused') {
          engineRef.current?.setState('playing');
        }
      }

      if (e.code === 'KeyM' && state === 'playing') {
        const nextMuted = !audioEngine.isMuted();
        audioEngine.setMuted(nextMuted);
        setMuteFlag(nextMuted);
        setMuted(nextMuted);
      }

      if (e.code === 'KeyR' && (state === 'playing' || state === 'paused')) {
        startStageRun(selectedStageRef.current, modeRef.current);
      }

      if (e.code === 'KeyF' && state === 'playing' && modal === 'none' && !e.repeat) {
        const cur = saveRef.current;
        persistSave({
          ...cur,
          settings: { ...cur.settings, autoFire: !cur.settings.autoFire },
        });
      }

      if (e.code === 'KeyH' && state === 'playing' && modal === 'none' && !e.repeat) {
        const cur = saveRef.current;
        const nextMode = cycleHeroControlMode(cur.settings.heroControlMode ?? 'assisted');
        persistSave({
          ...cur,
          settings: { ...cur.settings, heroControlMode: nextMode },
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startStageRun, persistSave]);

  const closeModal = useCallback(() => setActiveModal('none'), []);
  const openWorlds = useCallback(() => setActiveModal('worlds'), []);
  const openHowToPlay = useCallback(() => setActiveModal('howtoplay'), []);

  const handleOpenBuilding = useCallback((buildingId: TownBuildingId) => {
    switch (buildingId) {
      case 'castelo':
        setActiveModal('castle');
        break;
      case 'heroi':
        setActiveModal('hero');
        break;
      case 'arsenal':
        setActiveModal('arsenal');
        break;
      case 'loja_forja':
        setActiveModal('shop');
        break;
      case 'observatorio':
        setActiveModal('worlds');
        break;
      case 'mural':
        setActiveModal('achievements');
        break;
      case 'historia':
        setActiveModal('story');
        break;
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !audioEngine.isMuted();
    audioEngine.setMuted(nextMuted);
    setMuteFlag(nextMuted);
    setMuted(nextMuted);
  }, []);

  const handleReplayTutorial = useCallback(() => {
    const cur = saveRef.current;
    persistSave({
      ...cur,
      onboardingCompleted: false,
      seenTips: {},
    });
    triggerMeltTransition(() => startStageRun('1-1', 'sweet', { skipStartDialogue: true }));
  }, [persistSave, startStageRun, triggerMeltTransition]);

  const handleClaimDaily = useCallback(() => {
    const res = claimDailyReward(saveRef.current);
    if (res.coinsAwarded > 0) {
      audioEngine.playUnlock();
      persistSave(res.save);
      setDailyNotice(
        `Recompensa Diária (Dia ${res.newStreak}): +${res.coinsAwarded} Moedas${
          res.crystalsAwarded > 0 ? ` e +${res.crystalsAwarded} Cristais` : ''
        }!`
      );
    } else {
      setActiveModal('achievements');
    }
  }, [persistSave]);

  const handleUpgradeEvolution = useCallback((nodeId: string) => {
    const prevSave = saveRef.current;
    const next = buyEvolutionNode(prevSave, nodeId);
    if (next) {
      audioEngine.playUnlock();
      const targetBuilding = getBuildingForEvolutionNode(nodeId);
      const prevCastleStage = getBuildingProgress('castelo', prevSave).stage;
      const nextCastleStage = getBuildingProgress('castelo', next).stage;
      if (targetBuilding) {
        const prevStage = getBuildingProgress(targetBuilding.id, prevSave).stage;
        const nextStage = getBuildingProgress(targetBuilding.id, next).stage;
        if (nextStage > prevStage) {
          setStageUpBuildingId(targetBuilding.id);
          setDailyNotice(
            `${targetBuilding.shortLabel} evoluiu para ${getBuildingStageLabel(nextStage)}!`
          );
        } else if (nextCastleStage > prevCastleStage) {
          setStageUpBuildingId('castelo');
          setDailyNotice(
            `Castelo evoluiu para ${getBuildingStageLabel(nextCastleStage)}!`
          );
        }
      }
      persistSave(next);
    }
  }, [persistSave]);

  const handleUnlockCandy = useCallback((candyId: CandyId) => {
    const next = unlockCandy(saveRef.current, candyId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  }, [persistSave]);

  const handleEquipCandy = useCallback((candyId: CandyId, slot: 1 | 2 = 1) => {
    const next = equipCandySlot(saveRef.current, slot, candyId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  }, [persistSave]);

  const handleBuyShopItem = useCallback((itemId: string) => {
    const next = purchaseShopItem(saveRef.current, itemId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  }, [persistSave]);

  const handleBuyCrystalItem = useCallback((itemId: string) => {
    const next = purchaseCrystalShopItem(saveRef.current, itemId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  }, [persistSave]);

  const handleSelectSpecialization = useCallback((specId: SpecializationId) => {
    const res = unlockOrEquipSpecialization(saveRef.current, specId);
    if (res) {
      audioEngine.playUnlock();
      persistSave(res.save);
    }
  }, [persistSave]);

  const handleClaimStarMilestone = useCallback((milestoneId: string) => {
    const next = claimStarMilestone(saveRef.current, milestoneId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
      setDailyNotice('Baú de Estrelas resgatado!');
    }
  }, [persistSave]);

  const handleClaimWorldMastery = useCallback((worldId: number) => {
    const next = claimWorldMastery(saveRef.current, worldId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
      setDailyNotice(`Maestria 9★ do Mundo ${worldId} resgatada!`);
    }
  }, [persistSave]);

  const handleEquipSkin = useCallback((skinId: SkinId) => {
    persistSave({ ...saveRef.current, equippedSkin: skinId });
  }, [persistSave]);

  const handleToggleBoost = useCallback((boostId: BoostId) => {
    const cur = saveRef.current;
    const isActive = cur.activeBoosts.includes(boostId);
    if (isActive) {
      persistSave({
        ...cur,
        activeBoosts: cur.activeBoosts.filter((b) => b !== boostId),
        ownedBoosts: { ...cur.ownedBoosts, [boostId]: (cur.ownedBoosts[boostId] ?? 0) + 1 },
      });
    } else if ((cur.ownedBoosts[boostId] ?? 0) > 0) {
      persistSave({
        ...cur,
        activeBoosts: [...cur.activeBoosts, boostId],
        ownedBoosts: { ...cur.ownedBoosts, [boostId]: cur.ownedBoosts[boostId] - 1 },
      });
    }
  }, [persistSave]);

  const handleClaimMission = useCallback((missionId: string) => {
    const next = claimMissionReward(saveRef.current, missionId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  }, [persistSave]);

  const handleClaimAchievement = useCallback((achievementId: string) => {
    const res = claimAchievementReward(saveRef.current, achievementId);
    if (res) {
      audioEngine.playUnlock();
      persistSave(res.save);
      if (res.maxedEvoRefundCoins > 0) {
        setDailyNotice(
          `Selo "${res.claimed.title}" carimbado! (+${res.maxedEvoRefundCoins} Moedas extras pela melhoria já no máximo)`
        );
      }
    }
  }, [persistSave]);

  const handleUpdateSettings = useCallback((nextSettings: AccessibilitySettings) => {
    persistSave({ ...saveRef.current, settings: nextSettings });
  }, [persistSave]);

  const handleResetSave = useCallback(() => {
    void resetProgressData().then((fresh) => {
      audioEngine.setMuted(false);
      setMuted(false);
      persistSave(fresh);
      setSelectedStageId('1-1');
      setMode('sweet');
      setActiveDialogue(null);
      setRunSummary(null);
      setToastQueue([]);
      setActiveModal('none');
      engineRef.current?.setState('title');
      setDailyNotice('Todo o progresso foi apagado. Jogo reiniciado do zero!');
    });
  }, [persistSave]);

  useEffect(() => {
    if (screenState !== 'playing') return;
    const shouldStoryPause = Boolean(activeDialogue?.blocking && activeModal === 'none');
    engineRef.current?.setStoryPaused(shouldStoryPause);
  }, [activeDialogue, activeModal, screenState]);

  const handleCompleteDialogue = useCallback((sequenceId: string) => {
    setActiveDialogue((cur) => (cur && cur.id === sequenceId ? null : cur));
    if (screenStateRef.current === 'playing') {
      engineRef.current?.setStoryPaused(false);
      canvasRef.current?.focus();
    }
  }, []);

  const handleDismissBanner = useCallback((sequenceId: string) => {
    setActiveDialogue((cur) => (cur && cur.id === sequenceId ? null : cur));
    if (screenStateRef.current === 'playing') {
      engineRef.current?.setStoryPaused(false);
    }
  }, []);

  const handleBattleSpeechChange = useCallback((speech: BattleSpeechRenderView | null) => {
    engineRef.current?.setBattleSpeech(speech);
  }, []);

  const handleBoostRematch = () => {
    const cost = BALANCE.TURBO_REMATCH_COST;
    if (save.sugarCoins < cost) return;
    const next: SaveProgressData = {
      ...save,
      sugarCoins: save.sugarCoins - cost,
      activeBoosts: [...save.activeBoosts, 'start_shield'],
    };
    persistSave(next);
    startStageRun(selectedStageId, mode);
  };

  const rootClasses = [
    'relative w-full h-full overflow-hidden',
    save.settings.reduceMotion ? 'reduce-motion' : '',
    save.settings.highContrast ? 'high-contrast-mode' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const isArenaLayout =
    screenState === 'playing' || screenState === 'paused' || screenState === 'gameover';

  return (
    <div className={rootClasses} style={{ fontSize: `${Math.round(save.settings.uiScale * 16)}px` }}>
      {/* Dedicated Non-Overlapping Arena Layout (TopBar + Playfield Canvas + BottomDock) */}
      <div
        className={
          isArenaLayout
            ? 'fixed inset-0 z-0 flex flex-col bg-[#ffd6e7]'
            : 'fixed inset-0 z-0'
        }
      >
        {screenState === 'playing' && hud && (
          <GameTopBar
            hud={hud}
            sugarCoins={save.sugarCoins}
            muted={muted}
            onPause={() => engineRef.current?.setState('paused')}
            onRestart={() => startStageRun(selectedStageId, mode)}
            onToggleMute={handleToggleMute}
          />
        )}

        {/* Interactive Story Dialogue Box & Mid-Battle Wave Banners */}
        {activeModal === 'none' && screenState !== 'boot' && screenState !== 'title' && (
          <DialogueBox
            sequence={activeDialogue && (!onboardingCue || activeDialogue.blocking) ? activeDialogue : null}
            onComplete={handleCompleteDialogue}
            onDismissBanner={handleDismissBanner}
            onBattleSpeechChange={handleBattleSpeechChange}
          />
        )}

        <div
          className={
            isArenaLayout
              ? 'relative flex-1 min-h-0 w-full overflow-hidden flex items-center justify-center bg-[#ffd6e7]'
              : 'w-full h-full flex items-center justify-center bg-[#ffd6e7]'
          }
        >
          <canvas
            ref={canvasRef}
            data-testid="game-canvas"
            tabIndex={0}
            className="w-full h-full block outline-none"
          />
          {screenState === 'playing' && hud && (
            <PlayfieldGuideStrip
              onboardingCue={onboardingCue}
              activeTip={!activeDialogue || Boolean(activeDialogue.blocking) ? activeTip : null}
              pausedForTip={pausedForTip}
              onDismissOnboarding={() => engineRef.current?.dismissOnboarding()}
              onDismissTip={() => engineRef.current?.dismissMechanicTip()}
            />
          )}
          {screenState === 'playing' && hud && (
            <PlayfieldAlerts
              hud={hud}
              caption={caption}
              hasTopBanner={Boolean(onboardingCue || ((!activeDialogue || activeDialogue.blocking) && activeTip))}
            />
          )}
        </div>

        {screenState === 'playing' && hud && (
          <GameBottomDock
            hud={hud}
            idleFade={idleFade}
            colorblindMode={save.settings.colorblindMode}
            onSwapCandySlot={() => engineRef.current?.swapActiveCandySlot()}
          />
        )}
      </div>

      {/* Splash / Boot */}
      {screenState === 'boot' && (
        <SplashScreen
          onComplete={() => {
            hasExitedBootRef.current = true;
            audioEngine.unlock();
            audioEngine.startMusic();
            triggerMeltTransition(() => engineRef.current?.setState('title'));
          }}
        />
      )}

      {/* Fullscreen Evolving Confectionery Town Hub */}
      {screenState === 'title' && activeModal === 'none' && (
        <TownHomeScreen
          save={save}
          selectedStageId={selectedStageId}
          mode={mode}
          onStartPlay={() => triggerMeltTransition(() => startStageRun(selectedStageId, mode))}
          onOpenBuilding={handleOpenBuilding}
          onOpenHowToPlay={() => setActiveModal('howtoplay')}
          onOpenSettings={() => setActiveModal('settings')}
          onClaimDaily={handleClaimDaily}
          stageUpBuildingId={stageUpBuildingId}
        />
      )}

      {/* Pause / Victory / Defeat Modal */}
      {(screenState === 'paused' || (screenState === 'gameover' && !activeDialogue?.blocking)) &&
        activeModal === 'none' && (
          <ResultModal
            screenState={screenState}
            summary={runSummary}
            save={save}
            sugarCoins={save.sugarCoins}
            onResume={() => engineRef.current?.setState('playing')}
            onRestart={() => startStageRun(selectedStageId, mode)}
            onBoostRematch={handleBoostRematch}
            onNextStage={(nextStageId) => startStageRun(nextStageId, mode)}
            onOpenWorlds={openWorlds}
            onOpenHowToPlay={openHowToPlay}
            onGoHome={() => triggerMeltTransition(() => engineRef.current?.setState('title'))}
          />
        )}

      {/* Meta-Progression Modals */}
      {activeModal === 'worlds' && (
        <WorldMapModal
          save={save}
          selectedStageId={selectedStageId}
          mode={mode}
          onSelectMode={setMode}
          onSelectStage={setSelectedStageId}
          onPlayStage={(stageId) => triggerMeltTransition(() => startStageRun(stageId, mode))}
          onClaimStarMilestone={handleClaimStarMilestone}
          onClaimWorldMastery={handleClaimWorldMastery}
          onClose={closeModal}
        />
      )}

      {(activeModal === 'castle' || activeModal === 'hero') && (
        <BuildingUpgradeModal
          buildingId={activeModal === 'castle' ? 'castelo' : 'heroi'}
          save={save}
          onUpgradeNode={handleUpgradeEvolution}
          onSelectSpecialization={handleSelectSpecialization}
          onNavigateBuilding={handleOpenBuilding}
          onClose={closeModal}
        />
      )}

      {activeModal === 'arsenal' && (
        <ArsenalModal
          save={save}
          onEquipCandy={handleEquipCandy}
          onUnlockCandy={handleUnlockCandy}
          onUpgradeNode={handleUpgradeEvolution}
          onSelectSpecialization={handleSelectSpecialization}
          onNavigateBuilding={handleOpenBuilding}
          onClose={closeModal}
        />
      )}

      {activeModal === 'shop' && (
        <ShopModal
          save={save}
          onBuyItem={handleBuyShopItem}
          onBuyCrystalItem={handleBuyCrystalItem}
          onEquipSkin={handleEquipSkin}
          onToggleBoost={handleToggleBoost}
          onUpgradeNode={handleUpgradeEvolution}
          onNavigateBuilding={handleOpenBuilding}
          onClose={closeModal}
        />
      )}

      {activeModal === 'achievements' && (
        <AchievementsModal
          save={save}
          onClaimAchievement={handleClaimAchievement}
          onClaimMission={handleClaimMission}
          onClaimDaily={handleClaimDaily}
          onClose={closeModal}
        />
      )}

      {activeModal === 'story' && (
        <StoryModal save={save} onClose={closeModal} />
      )}

      {activeModal === 'howtoplay' && (
        <HowToPlayModal
          isMidRun={screenState === 'paused'}
          ultimateUnlocked={save.unlockedCandies.includes('estrela_acucar')}
          onReplayTutorial={handleReplayTutorial}
          onClose={closeModal}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={save.settings}
          onUpdateSettings={handleUpdateSettings}
          onReplayTutorial={handleReplayTutorial}
          onResetSave={handleResetSave}
          onClose={closeModal}
        />
      )}

      {/* Offline Status Banner */}
      <OfflineIndicator />

      {/* Daily Reward Toast */}
      {dailyNotice && (
        <div
          role="status"
          className="fixed bottom-[calc(var(--platform-badge-inset)+12px)] left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-24px)] text-center px-5 py-3 rounded-2xl candy-btn-gold text-sm sm:text-base"
        >
          {dailyNotice}
        </div>
      )}

      {/* Achievement Unlock Toast */}
      <AchievementToast
        achievement={toastQueue[0] ?? null}
        onDismiss={() => setToastQueue((q) => q.slice(1))}
      />

      {/* Melt Syrup Screen Transition */}
      <MeltTransition active={meltActive} />
    </div>
  );
}
