import type { ChamberCorridor } from './rules';
import type { SkinId } from './types';

export const CHAMBER_GEOMETRY = {
  LEFT_WALL_X: 198,
  RIGHT_WALL_X: 434,
  WALL_W: 12,
  OUTER_LEFT_X: 56,
  OUTER_RIGHT_X: 576,
  CHAMBER_TOP_Y: 516,
  CHAMBER_BOTTOM_Y: 746,
  LOCK_LEFT_X: 46,
  LOCK_RIGHT_END_X: 584,
  MAX_FUNNEL_DAMAGE_MULT: 1.65,
  DEFAULT_MOUTH_Y: {
    left: 514,
    center: 510,
    right: 518,
  } as Record<ChamberCorridor, number>,
  CABINET_RECT: { x: 35, y: 513, w: 560, h: 240 },
  BOARD_RECT: { x: 43, y: 521, w: 544, h: 224 },
  PILLAR_XS: [122, 320, 516] as const,
} as const;

export const PALETTE = {
  outlineInk: '#3b1732',
  enemyOutline: '#1f2b14',
  darkInterior: '#240d1e',
  icingWhite: '#fff5f8',
  goldHighlight: '#ffd63b',
  brassTrim: '#ffd166',
  mintAccent: '#45d9b8',
  strawberryAccent: '#ff5ca8',
  amberAccent: '#ffb830',
} as const;

export interface BridgeLaneTheme {
  top: number;
  h: number;
  fill: string;
  edge: string;
  sprinkle: string;
  shade: string;
  grout: string;
  tiles: readonly string[];
}

export const BRIDGE_LANE_THEMES: readonly BridgeLaneTheme[] = [
  {
    top: 88,
    h: 119,
    fill: '#ffe2ee',
    edge: '#ff85b3',
    sprinkle: '#ff4f9a',
    shade: 'rgba(219, 86, 139, 0.10)',
    grout: '#e8b9c9',
    tiles: ['#ffc6dc', '#ffe6f0', '#ffadd0', '#fde8d0'],
  },
  {
    top: 207,
    h: 118,
    fill: '#fff4dd',
    edge: '#f59e0b',
    sprinkle: '#38bdf8',
    shade: 'rgba(217, 145, 59, 0.09)',
    grout: '#e6c598',
    tiles: ['#fff5df', '#ffe2ad', '#f8cc91', '#ffeec9'],
  },
  {
    top: 325,
    h: 119,
    fill: '#dffaf0',
    edge: '#2dd4bf',
    sprinkle: '#a855f7',
    shade: 'rgba(20, 160, 140, 0.10)',
    grout: '#a8dfd0',
    tiles: ['#c4f5e4', '#e8fff7', '#a6ebd6', '#fff2df'],
  },
  {
    top: 88,
    h: 90,
    fill: '#efe6ff',
    edge: '#a855f7',
    sprinkle: '#ff5ca8',
    shade: 'rgba(139, 92, 246, 0.10)',
    grout: '#cbb6ea',
    tiles: ['#e2d1ff', '#f5eeff', '#d4bbff', '#ffe8f5'],
  },
  {
    top: 325,
    h: 90,
    fill: '#ffe9d6',
    edge: '#fb7185',
    sprinkle: '#38bdf8',
    shade: 'rgba(234, 88, 12, 0.09)',
    grout: '#e8c0a2',
    tiles: ['#ffd9ba', '#fff1e4', '#ffc7a3', '#ffe8dc'],
  },
] as const;

export const STRAW_CORRIDOR_COLORS: Record<ChamberCorridor, { hex: string; rgb: string }> = {
  left: { hex: '#ff5ca8', rgb: '255, 195, 70' },
  center: { hex: '#45d9b8', rgb: '69, 217, 184' },
  right: { hex: '#ffb830', rgb: '255, 168, 76' },
};

export interface CannonSkinPalette {
  barrel: string;
  dark: string;
  light: string;
  trim: string;
  wheel: string;
  hub: string;
  stripe: string;
}

export const CANNON_SKIN_PALETTES: Record<SkinId, CannonSkinPalette> = {
  classic: {
    barrel: '#ff5ca8',
    dark: '#db2777',
    light: '#ff9ecf',
    trim: '#ffd166',
    wheel: '#5c331c',
    hub: '#ffd63b',
    stripe: '#fff5f8',
  },
  caramel_gold: {
    barrel: '#f59e0b',
    dark: '#b45309',
    light: '#fde68a',
    trim: '#fff7ed',
    wheel: '#6b3410',
    hub: '#fef08a',
    stripe: '#fffbeb',
  },
  mint_frost: {
    barrel: '#2dd4bf',
    dark: '#0f766e',
    light: '#a7f3d0',
    trim: '#ffffff',
    wheel: '#134e4a',
    hub: '#67e8f9',
    stripe: '#ecfeff',
  },
  berry_royal: {
    barrel: '#9333ea',
    dark: '#6b21a8',
    light: '#d8b4fe',
    trim: '#fde047',
    wheel: '#3b0764',
    hub: '#fef08a',
    stripe: '#faf5ff',
  },
  golden_chef: {
    barrel: '#fbbf24',
    dark: '#b45309',
    light: '#fef3c7',
    trim: '#fffbeb',
    wheel: '#78350f',
    hub: '#ffffff',
    stripe: '#ffffff',
  },
  ruby_royal: {
    barrel: '#e11d48',
    dark: '#881337',
    light: '#fda4af',
    trim: '#fcd34d',
    wheel: '#4c0519',
    hub: '#fde68a',
    stripe: '#fff1f2',
  },
  crystal_void: {
    barrel: '#0ea5e9',
    dark: '#1e1b4b',
    light: '#a5f3fc',
    trim: '#f472b6',
    wheel: '#312e81',
    hub: '#67e8f9',
    stripe: '#ecfeff',
  },
  aurora_pastel: {
    barrel: '#ec4899',
    dark: '#7e22ce',
    light: '#a5f3fc',
    trim: '#fde047',
    wheel: '#4c1d95',
    hub: '#67e8f9',
    stripe: '#fdf2f8',
  },
};

export const AIM_TIER_COLORS = {
  best: '#ffd63b',
  good: '#45d9b8',
  neutral: '#fff3e6',
  warning: '#fb7185',
} as const;

export interface BossPalette {
  cape: string;
  body?: string;
  crown?: string;
}

export const BOSS_PALETTES: Record<number, BossPalette> = {
  1: { cape: '#3b0764' },
  2: { cape: '#7c2d12', body: '#3f6212', crown: '#65a30d' },
  3: { cape: '#312e81', body: '#4c1d95', crown: '#a78bfa' },
  4: { cape: '#115e59', body: '#134e4a', crown: '#2dd4bf' },
  5: { cape: '#7f1d1d', body: '#2f5e1e', crown: '#84cc16' },
  6: { cape: '#14532d', body: '#166534', crown: '#bef264' },
};

export interface WorldWorkshopTheme {
  wallTop: string;
  wallBottom: string;
  archFill: string;
  pipeBase: string;
  pipeHighlight: string;
  gearFill: string;
  spotlightRgba: string;
  cabinetTop: string;
  cabinetMid: string;
  cabinetBottom: string;
  boardTop: string;
  boardMid: string;
  boardBottom: string;
  dividerLight: string;
  dividerMid: string;
  dividerDark: string;
  bridgeBeamTop: string;
  bridgeBeamBottom: string;
}

export const WORLD_WORKSHOP_THEMES: Record<number, WorldWorkshopTheme> = {
  1: {
    wallTop: '#5e2b45',
    wallBottom: '#351428',
    archFill: '#471d34',
    pipeBase: '#d48d46',
    pipeHighlight: '#fde68a',
    gearFill: '#8b4d2b',
    spotlightRgba: 'rgba(255, 224, 166, 0.16)',
    cabinetTop: '#efc072',
    cabinetMid: '#c8803c',
    cabinetBottom: '#8c4e22',
    boardTop: '#e8d0c6',
    boardMid: '#f2e1d9',
    boardBottom: '#dfc2b7',
    dividerLight: '#d88c5c',
    dividerMid: '#b46945',
    dividerDark: '#8c4b2d',
    bridgeBeamTop: '#f3c184',
    bridgeBeamBottom: '#9c5b34',
  },
  2: {
    wallTop: '#542654',
    wallBottom: '#2d1333',
    archFill: '#401b45',
    pipeBase: '#e879a8',
    pipeHighlight: '#fbcfe8',
    gearFill: '#9d4d7c',
    spotlightRgba: 'rgba(255, 198, 232, 0.16)',
    cabinetTop: '#f5b5d2',
    cabinetMid: '#d46b9e',
    cabinetBottom: '#8c3b67',
    boardTop: '#edd9e7',
    boardMid: '#f7e9f3',
    boardBottom: '#e2c5da',
    dividerLight: '#d97fb0',
    dividerMid: '#b05689',
    dividerDark: '#7d3760',
    bridgeBeamTop: '#f9a8d4',
    bridgeBeamBottom: '#9d4375',
  },
  3: {
    wallTop: '#5b3019',
    wallBottom: '#2f160c',
    archFill: '#452211',
    pipeBase: '#e58a2d',
    pipeHighlight: '#fef08a',
    gearFill: '#a15821',
    spotlightRgba: 'rgba(255, 194, 102, 0.17)',
    cabinetTop: '#f6bd60',
    cabinetMid: '#cf7c2c',
    cabinetBottom: '#874515',
    boardTop: '#eed9c2',
    boardMid: '#f7eadb',
    boardBottom: '#e2c5a6',
    dividerLight: '#df944a',
    dividerMid: '#b56827',
    dividerDark: '#824415',
    bridgeBeamTop: '#f7b267',
    bridgeBeamBottom: '#9a4f1b',
  },
  4: {
    wallTop: '#2c1f4d',
    wallBottom: '#170f2e',
    archFill: '#21163d',
    pipeBase: '#67e8d6',
    pipeHighlight: '#ccfbf1',
    gearFill: '#5b438a',
    spotlightRgba: 'rgba(125, 240, 224, 0.15)',
    cabinetTop: '#a78bfa',
    cabinetMid: '#6d48b8',
    cabinetBottom: '#402678',
    boardTop: '#ded7ef',
    boardMid: '#ede8f7',
    boardBottom: '#cfc4e6',
    dividerLight: '#9677d6',
    dividerMid: '#6b4ca8',
    dividerDark: '#48307a',
    bridgeBeamTop: '#c4b5fd',
    bridgeBeamBottom: '#5b3c99',
  },
  5: {
    wallTop: '#4e1d30',
    wallBottom: '#280d19',
    archFill: '#3b1424',
    pipeBase: '#fbbf24',
    pipeHighlight: '#fef3c7',
    gearFill: '#8c3148',
    spotlightRgba: 'rgba(255, 209, 102, 0.17)',
    cabinetTop: '#f59e0b',
    cabinetMid: '#b91c4e',
    cabinetBottom: '#6b1230',
    boardTop: '#edd3db',
    boardMid: '#f7e5eb',
    boardBottom: '#e0beca',
    dividerLight: '#dc6988',
    dividerMid: '#a83e5d',
    dividerDark: '#75233d',
    bridgeBeamTop: '#fda4af',
    bridgeBeamBottom: '#881337',
  },
  6: {
    wallTop: '#1d3b2f',
    wallBottom: '#0f211b',
    archFill: '#152b22',
    pipeBase: '#a3e635',
    pipeHighlight: '#ecfccb',
    gearFill: '#2e6149',
    spotlightRgba: 'rgba(163, 230, 53, 0.14)',
    cabinetTop: '#84cc16',
    cabinetMid: '#3f7d44',
    cabinetBottom: '#1c4529',
    boardTop: '#d7e8d8',
    boardMid: '#e8f3e9',
    boardBottom: '#c4dcc6',
    dividerLight: '#65a86b',
    dividerMid: '#3e7a48',
    dividerDark: '#264f2f',
    bridgeBeamTop: '#bef264',
    bridgeBeamBottom: '#365314',
  },
};
