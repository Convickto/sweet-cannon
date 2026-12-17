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
}

export type OnboardingEvent =
  | { type: 'funnel_hit' }
  | { type: 'ammo_delivered' }
  | { type: 'hero_lane_changed' }
  | { type: 'hero_mode_changed' }
  | { type: 'dismiss' }
  | { type: 'tick'; dt: number };

export const MECHANIC_TIPS: Record<MechanicTipId, MechanicTipDef> = {
  bitter_bumper: {
    id: 'bitter_bumper',
    title: 'Triturador Amargo',
    message: 'Rebate seus doces na câmara — use o ângulo a favor ou mire longe dele!',
  },
  candy_swap: {
    id: 'candy_swap',
    title: 'Portal de Troca',
    message: 'Transforma o doce que passa pelo portão em outro sabor especial.',
  },
  jilo_sniper: {
    id: 'jilo_sniper',
    title: 'Jiló Atirador',
    message: 'Quando o olho dele brilhar roxo, troque a Jujuba de passarela para desviar!',
  },
  hero_manual: {
    id: 'hero_manual',
    title: 'Heroína Manual (+12% Dano)',
    message: 'Toque na própria passarela, clique em Atirar ou segure Espaço para disparar sua reserva!',
  },
};

export function createOnboardingState(stageId: string, shouldRunOnboarding: boolean): OnboardingState {
  const active = shouldRunOnboarding && stageId === '1-1';
  return {
    active,
    step: active ? 'aim_cannon' : 'done',
    stepElapsedSec: 0,
    completedNow: false,
  };
}

export function advanceOnboardingState(
  state: OnboardingState,
  event: OnboardingEvent
): OnboardingState {
  if (!state.active || state.step === 'done') {
    return state.completedNow ? { ...state, completedNow: false } : state;
  }

  if (event.type === 'dismiss') {
    return {
      active: false,
      step: 'done',
      stepElapsedSec: 0,
      completedNow: true,
    };
  }

  const nextElapsed =
    event.type === 'tick' ? state.stepElapsedSec + Math.max(0, event.dt) : state.stepElapsedSec;

  let nextStep: OnboardingStepId = state.step;

  if (state.step === 'aim_cannon') {
    if (event.type === 'funnel_hit' || nextElapsed >= 14) {
      nextStep = 'watch_straws';
    }
  } else if (state.step === 'watch_straws') {
    if ((event.type === 'ammo_delivered' && nextElapsed >= 1.2) || nextElapsed >= 5.5) {
      nextStep = 'move_hero';
    }
  } else if (state.step === 'move_hero') {
    if (event.type === 'hero_lane_changed' || nextElapsed >= 11) {
      nextStep = 'explore_modes';
    }
  } else if (state.step === 'explore_modes') {
    if (event.type === 'hero_mode_changed' || nextElapsed >= 7.5) {
      nextStep = 'done';
    }
  }

  if (nextStep !== state.step) {
    const isDone = nextStep === 'done';
    return {
      active: !isDone,
      step: nextStep,
      stepElapsedSec: 0,
      completedNow: isDone,
    };
  }

  return {
    ...state,
    stepElapsedSec: nextElapsed,
    completedNow: false,
  };
}

export function getOnboardingCue(
  state: OnboardingState,
  heroControlMode: HeroControlMode
): OnboardingCue | null {
  if (!state.active || state.step === 'done') return null;

  switch (state.step) {
    case 'aim_cannon':
      return {
        step: 'aim_cannon',
        stepIndex: 1,
        totalSteps: 4,
        targetZone: 'cannon',
        title: '1. Mire o Canhão nos portões ×2 / ×3',
        subtitle: 'Arraste na câmara ou use A/D (←/→) para multiplicar seus doces.',
      };
    case 'watch_straws':
      return {
        step: 'watch_straws',
        stepIndex: 2,
        totalSteps: 4,
        targetZone: 'straws',
        title: '2. Os doces sobem pelos dutos!',
        subtitle: 'Cada doce multiplicado alimenta a mochila da Jujuba lá em cima.',
      };
    case 'move_hero':
      return {
        step: 'move_hero',
        stepIndex: 3,
        totalSteps: 4,
        targetZone: 'bridge',
        title: '3. Mova a Jujuba entre as 3 passarelas',
        subtitle:
          heroControlMode === 'auto'
            ? 'No modo Auto ela troca sozinha; em Assistido ou Manual toque na ponte ou use W/S.'
            : 'Toque numa passarela ou use W/S (↑/↓) para defender e pegar bônus.',
      };
    case 'explore_modes':
      return {
        step: 'explore_modes',
        stepIndex: 4,
        totalSteps: 4,
        targetZone: 'modes',
        title: '4. Escolha seu estilo embaixo',
        subtitle: 'Auto (sozinha) · Assistido (híbrido) · Manual (você controla lane e tiro!).',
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
