import type {
  HeroControlMode,
  MechanicTipDef,
  MechanicTipId,
  OnboardingCue,
  OnboardingStepId,
  OnboardingTargetZone,
} from './types';

export type {
  MechanicTipDef,
  MechanicTipId,
  OnboardingCue,
  OnboardingStepId,
  OnboardingTargetZone,
};

export interface OnboardingState {
  active: boolean;
  step: OnboardingStepId;
  stepElapsedSec: number;
  completedNow: boolean;
  laneCount?: 1 | 2 | 3 | 4 | 5;
  ultimateReady?: boolean;
}

export type OnboardingEvent =
  | { type: 'cannon_aimed' }
  | { type: 'funnel_hit' }
  | { type: 'ammo_delivered' }
  | { type: 'hero_lane_changed' }
  | { type: 'hero_mode_changed' }
  | { type: 'cannon_mode_changed' }
  | { type: 'ultimate_triggered' }
  | { type: 'dismiss' }
  | { type: 'tick'; dt: number };

export const MECHANIC_TIPS: Record<MechanicTipId, MechanicTipDef> = {
  bitter_bumper: {
    id: 'bitter_bumper',
    title: 'Triturador Amargo',
    message: 'Rebate seus doces na câmara — mire longe dele ou use o ângulo!',
    actionRequired: false,
  },
  candy_swap: {
    id: 'candy_swap',
    title: 'Portal de Troca',
    message: 'Transforma o doce que atravessa o portão em outro sabor especial.',
    actionRequired: false,
  },
  jilo_sniper: {
    id: 'jilo_sniper',
    title: 'Jiló Atirador',
    message: 'Olho roxo = tiro reto! Troque a Jujuba de faixa para desviar.',
    actionRequired: false,
  },
  hero_manual: {
    id: 'hero_manual',
    title: 'Modo Manual (+12% Dano)',
    message: 'Toque à frente da Jujuba na faixa dela (ou Espaço) para disparar sua reserva!',
    actionRequired: true,
  },
  ultimate_ready: {
    id: 'ultimate_ready',
    title: 'Termômetro no Máximo: Chuva ★',
    message: 'Toque no termômetro do castelo, dê 2 dedos na tela ou aperte [Q] para ativar!',
    actionRequired: true,
  },
  lane_switch: {
    id: 'lane_switch',
    title: 'Ponte com Mais Faixas!',
    message: 'Toque em outra faixa na ponte ou deslize ↕ na câmara (W/S) para mover a Jujuba.',
    actionRequired: true,
  },
};

export function createOnboardingState(
  stageId: string,
  shouldRunOnboarding: boolean,
  options?: { laneCount?: 1 | 2 | 3 | 4 | 5; ultimateReady?: boolean }
): OnboardingState {
  const active = shouldRunOnboarding && stageId === '1-1';
  return {
    active,
    step: active ? 'aim_cannon' : 'done',
    stepElapsedSec: 0,
    completedNow: false,
    laneCount: options?.laneCount ?? 1,
    ultimateReady: options?.ultimateReady ?? false,
  };
}

export function advanceOnboardingState(
  state: OnboardingState,
  event: OnboardingEvent,
  options?: { laneCount?: 1 | 2 | 3 | 4 | 5; ultimateReady?: boolean }
): OnboardingState {
  if (!state.active || state.step === 'done') {
    return state.completedNow ? { ...state, completedNow: false } : state;
  }

  if (event.type === 'dismiss') {
    return {
      ...state,
      active: false,
      step: 'done',
      stepElapsedSec: 0,
      completedNow: true,
    };
  }

  const laneCount = options?.laneCount ?? state.laneCount ?? 3;
  const ultimateReady = options?.ultimateReady ?? state.ultimateReady ?? false;

  const nextElapsed =
    event.type === 'tick' ? state.stepElapsedSec + Math.max(0, event.dt) : state.stepElapsedSec;

  let nextStep: OnboardingStepId = state.step;

  if (state.step === 'aim_cannon') {
    if (event.type === 'cannon_aimed' || event.type === 'funnel_hit') {
      nextStep = 'watch_straws';
    }
  } else if (state.step === 'watch_straws') {
    if ((event.type === 'ammo_delivered' && nextElapsed >= 1.0) || nextElapsed >= 3.2) {
      nextStep = laneCount > 1 ? 'move_hero' : 'explore_modes';
    }
  } else if (state.step === 'move_hero') {
    if (event.type === 'hero_lane_changed') {
      nextStep = 'explore_modes';
    }
  } else if (state.step === 'explore_modes') {
    if (event.type === 'hero_mode_changed') {
      nextStep = 'two_finger_gestures';
    }
  } else if (state.step === 'two_finger_gestures') {
    if (
      event.type === 'cannon_mode_changed' ||
      (ultimateReady && event.type === 'ultimate_triggered')
    ) {
      nextStep = 'done';
    }
  }

  if (nextStep !== state.step) {
    const isDone = nextStep === 'done';
    return {
      ...state,
      laneCount,
      ultimateReady,
      active: !isDone,
      step: nextStep,
      stepElapsedSec: 0,
      completedNow: isDone,
    };
  }

  return {
    ...state,
    laneCount,
    ultimateReady,
    stepElapsedSec: nextElapsed,
    completedNow: false,
  };
}

export function shouldPauseBattleForTip(
  state: OnboardingState,
  activeTip: MechanicTipDef | null
): boolean {
  if (state.active && state.step !== 'done') {
    return true;
  }
  return Boolean(activeTip?.actionRequired);
}

export function getOnboardingCue(
  state: OnboardingState,
  heroControlMode: HeroControlMode,
  ultimateReady = state.ultimateReady ?? false
): OnboardingCue | null {
  if (!state.active || state.step === 'done') return null;

  const hasMultiLane = (state.laneCount ?? 3) > 1;
  const totalSteps = hasMultiLane ? 5 : 4;

  switch (state.step) {
    case 'aim_cannon':
      return {
        step: 'aim_cannon',
        stepIndex: 1,
        totalSteps,
        targetZone: 'cannon',
        title: 'Arraste para mirar nos ×2 / ×3',
        subtitle: 'Deslize na câmara (ou A/D) para mirar e multiplicar os doces.',
        actionRequired: true,
      };
    case 'watch_straws':
      return {
        step: 'watch_straws',
        stepIndex: 2,
        totalSteps,
        targetZone: 'straws',
        title: 'Dutos levam doces à Jujuba',
        subtitle: 'Tudo que passa pelos canudos carrega a reserva da heroína.',
        actionRequired: false,
      };
    case 'move_hero':
      return {
        step: 'move_hero',
        stepIndex: 3,
        totalSteps,
        targetZone: 'bridge',
        title: 'Toque na ponte ou deslize ↕',
        subtitle:
          heroControlMode === 'auto'
            ? 'No Assistido/Manual, toque em outra faixa ou deslize ↕ na câmara (W/S).'
            : 'Toque em outra faixa na ponte ou deslize ↕ para mover a Jujuba.',
        actionRequired: true,
      };
    case 'explore_modes':
      return {
        step: 'explore_modes',
        stepIndex: hasMultiLane ? 4 : 3,
        totalSteps,
        targetZone: 'modes',
        title: 'Toque na Jujuba p/ trocar modo',
        subtitle: 'Alterna Auto, Assistido e Manual (+12% dano · tecla H).',
        actionRequired: true,
      };
    case 'two_finger_gestures':
      return ultimateReady
        ? {
            step: 'two_finger_gestures',
            stepIndex: totalSteps,
            totalSteps,
            targetZone: 'two_finger',
            title: '2 dedos: Arraste = Canhão · Toque = ★',
            subtitle: 'Arraste 2 dedos p/ Auto/Manual [F]. Toque 2 dedos ou ★ = Especial [Q].',
            actionRequired: true,
          }
        : {
            step: 'two_finger_gestures',
            stepIndex: totalSteps,
            totalSteps,
            targetZone: 'two_finger',
            title: 'Arraste 2 dedos: Canhão Auto/Manual',
            subtitle: 'Arraste com 2 dedos na câmara (ou tecla F) para alternar o disparo.',
            actionRequired: true,
          };
  }
}

export function pickContextualTip(
  tipId: MechanicTipId,
  seenTips: Record<string, boolean> | undefined
): MechanicTipDef | null {
  if (seenTips && seenTips[tipId]) return null;
  return MECHANIC_TIPS[tipId] ?? null;
}
