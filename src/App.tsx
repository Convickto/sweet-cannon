/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementToast } from './components/AchievementToast';
import { AchievementsModal } from './components/AchievementsModal';
import { ArsenalModal } from './components/ArsenalModal';
import { DialogueBox } from './components/DialogueBox';
import { EvolutionTreeModal } from './components/EvolutionTreeModal';
import { GameBottomDock, GameTopBar, PlayfieldAlerts } from './components/GameHud';
import { HomeScreen } from './components/HomeScreen';
import { HowToPlayModal } from './components/HowToPlayModal';
import { MeltTransition } from './components/MeltTransition';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ResultModal } from './components/ResultModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { SplashScreen } from './components/SplashScreen';
import { StoryModal } from './components/StoryModal';
import { WorldMapModal } from './components/WorldMapModal';
import { audioEngine } from './game/audio';
import { BALANCE } from './game/balance';
import { STAGES } from './game/catalog';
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
import type {
  AccessibilitySettings,
  AchievementDef,
  BoostId,
  CandyId,
  DialogueSequence,
  DifficultyMode,
  GameScreenState,
  HeroControlMode,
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
  | 'evolution'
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
  const [onboardingCue, setOnboardingCue] = useState<OnboardingCue | null>(null);
  const [activeTip, setActiveTip] = useState<MechanicTipDef | null>(null);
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
    const t = window.setTimeout(() => setDailyNotice(null), 2000);
    return () => window.clearTimeout(t);
  }, [dailyNotice]);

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

  const handleToggleMute = () => {
    const nextMuted = !muted;
    audioEngine.setMuted(nextMuted);
    setMuteFlag(nextMuted);
    setMuted(nextMuted);
  };

  const handleToggleAutoFire = () => {
    const cur = saveRef.current;
    persistSave({
      ...cur,
      settings: { ...cur.settings, autoFire: !cur.settings.autoFire },
    });
  };

  const handleSetHeroControlMode = (nextMode: HeroControlMode) => {
    const cur = saveRef.current;
    if ((cur.settings.heroControlMode ?? 'assisted') === nextMode) return;
    persistSave({
      ...cur,
      settings: { ...cur.settings, heroControlMode: nextMode },
    });
  };

  const handleReplayTutorial = () => {
    const cur = saveRef.current;
    persistSave({
      ...cur,
      onboardingCompleted: false,
      seenTips: {},
    });
    triggerMeltTransition(() => startStageRun('1-1', 'sweet', { skipStartDialogue: true }));
  };

  const handleClaimDaily = () => {
    const res = claimDailyReward(save);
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
  };

  const handleUpgradeEvolution = (nodeId: string) => {
    const next = buyEvolutionNode(save, nodeId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  };

  const handleUnlockCandy = (candyId: CandyId) => {
    const next = unlockCandy(save, candyId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  };

  const handleEquipCandy = (candyId: CandyId, slot: 1 | 2 = 1) => {
    const next = equipCandySlot(save, slot, candyId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  };

  const handleBuyShopItem = (itemId: string) => {
    const next = purchaseShopItem(save, itemId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  };

  const handleBuyCrystalItem = (itemId: string) => {
    const next = purchaseCrystalShopItem(save, itemId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  };

  const handleSelectSpecialization = (specId: SpecializationId) => {
    const res = unlockOrEquipSpecialization(save, specId);
    if (res) {
      audioEngine.playUnlock();
      persistSave(res.save);
    }
  };

  const handleClaimStarMilestone = (milestoneId: string) => {
    const next = claimStarMilestone(save, milestoneId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
      setDailyNotice('Baú de Estrelas resgatado!');
    }
  };

  const handleClaimWorldMastery = (worldId: number) => {
    const next = claimWorldMastery(save, worldId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
      setDailyNotice(`Maestria 9★ do Mundo ${worldId} resgatada!`);
    }
  };

  const handleEquipSkin = (skinId: SkinId) => {
    persistSave({ ...save, equippedSkin: skinId });
  };

  const handleToggleBoost = (boostId: BoostId) => {
    const isActive = save.activeBoosts.includes(boostId);
    if (isActive) {
      persistSave({
        ...save,
        activeBoosts: save.activeBoosts.filter((b) => b !== boostId),
        ownedBoosts: { ...save.ownedBoosts, [boostId]: (save.ownedBoosts[boostId] ?? 0) + 1 },
      });
    } else if ((save.ownedBoosts[boostId] ?? 0) > 0) {
      persistSave({
        ...save,
        activeBoosts: [...save.activeBoosts, boostId],
        ownedBoosts: { ...save.ownedBoosts, [boostId]: save.ownedBoosts[boostId] - 1 },
      });
    }
  };

  const handleClaimMission = (missionId: string) => {
    const next = claimMissionReward(save, missionId);
    if (next) {
      audioEngine.playUnlock();
      persistSave(next);
    }
  };

  const handleClaimAchievement = (achievementId: string) => {
    const res = claimAchievementReward(save, achievementId);
    if (res) {
      audioEngine.playUnlock();
      persistSave(res.save);
      if (res.maxedEvoRefundCoins > 0) {
        setDailyNotice(
          `Selo "${res.claimed.title}" carimbado! (+${res.maxedEvoRefundCoins} Moedas extras pela melhoria já no máximo)`
        );
      }
    }
  };

  const handleUpdateSettings = (nextSettings: AccessibilitySettings) => {
    persistSave({ ...save, settings: nextSettings });
  };

  const handleResetSave = () => {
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
  };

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
            <PlayfieldAlerts
              hud={hud}
              caption={caption}
              onboardingCue={onboardingCue}
              activeTip={activeTip}
              onDismissOnboarding={() => engineRef.current?.dismissOnboarding()}
              onDismissTip={() => engineRef.current?.dismissMechanicTip()}
            />
          )}
        </div>

        {screenState === 'playing' && hud && (
          <GameBottomDock
            hud={hud}
            sugarCoins={save.sugarCoins}
            idleFade={idleFade}
            colorblindMode={save.settings.colorblindMode}
            onToggleAutoFire={handleToggleAutoFire}
            onManualFire={() => engineRef.current?.triggerManualFireBurst()}
            onTriggerUltimate={() => engineRef.current?.triggerUltimate()}
            onStepHeroLane={(dir) => engineRef.current?.stepHeroLane(dir)}
            onSetHeroLane={(lane) => engineRef.current?.setHeroLane(lane)}
            onSetHeroControlMode={handleSetHeroControlMode}
            onHeroManualShot={() => engineRef.current?.triggerHeroManualShot()}
            onHeroManualFireHeld={(held) => engineRef.current?.setHeroManualFireHeld(held)}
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

      {/* Home / Title */}
      {screenState === 'title' && activeModal === 'none' && (
        <HomeScreen
          save={save}
          selectedStageId={selectedStageId}
          mode={mode}
          onSelectMode={setMode}
          onStartPlay={() => triggerMeltTransition(() => startStageRun(selectedStageId, mode))}
          onOpenWorlds={() => setActiveModal('worlds')}
          onOpenEvolution={() => setActiveModal('evolution')}
          onOpenArsenal={() => setActiveModal('arsenal')}
          onOpenShop={() => setActiveModal('shop')}
          onOpenAchievements={() => setActiveModal('achievements')}
          onOpenStory={() => setActiveModal('story')}
          onOpenHowToPlay={() => setActiveModal('howtoplay')}
          onOpenSettings={() => setActiveModal('settings')}
          onClaimDaily={handleClaimDaily}
          onResetSave={handleResetSave}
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
            onOpenWorlds={() => setActiveModal('worlds')}
            onOpenHowToPlay={() => setActiveModal('howtoplay')}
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
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'evolution' && (
        <EvolutionTreeModal
          save={save}
          onUpgradeNode={handleUpgradeEvolution}
          onSelectSpecialization={handleSelectSpecialization}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'arsenal' && (
        <ArsenalModal
          save={save}
          onEquipCandy={handleEquipCandy}
          onUnlockCandy={handleUnlockCandy}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'shop' && (
        <ShopModal
          save={save}
          onBuyItem={handleBuyShopItem}
          onBuyCrystalItem={handleBuyCrystalItem}
          onEquipSkin={handleEquipSkin}
          onToggleBoost={handleToggleBoost}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'achievements' && (
        <AchievementsModal
          save={save}
          onClaimAchievement={handleClaimAchievement}
          onClaimMission={handleClaimMission}
          onClaimDaily={handleClaimDaily}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'story' && (
        <StoryModal save={save} onClose={() => setActiveModal('none')} />
      )}

      {activeModal === 'howtoplay' && (
        <HowToPlayModal
          isMidRun={screenState === 'paused'}
          onReplayTutorial={handleReplayTutorial}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={save.settings}
          onUpdateSettings={handleUpdateSettings}
          onReplayTutorial={handleReplayTutorial}
          onResetSave={handleResetSave}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Interactive Story Dialogue Box & Mid-Battle Wave Banners */}
      {activeModal === 'none' && screenState !== 'boot' && screenState !== 'title' && (
        <DialogueBox
          sequence={activeDialogue}
          onComplete={handleCompleteDialogue}
          onDismissBanner={handleDismissBanner}
        />
      )}

      {/* Offline Status Banner */}
      <OfflineIndicator />

      {/* Daily Reward Toast */}
      {dailyNotice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-24px)] text-center px-5 py-3 rounded-2xl bg-[#ffd63b] text-[#3b1732] font-candy text-sm sm:text-base border-3 border-[#3b1732] shadow-[0_4px_0_#3b1732]"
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
