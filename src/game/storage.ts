import { CANDIES } from './catalog';
import { openDB, type IDBPDatabase } from 'idb';
import { logger } from './logger';
import { createDefaultSave, getTodayKey, getWeekKey, refreshDailyMissionsIfNeeded } from './progression';
import type { SaveProgressData } from './types';

const DB_NAME = 'sweet-cannon-db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const SAVE_KEY = 'primary_save';
const FLAG_MUTE = 'sc_muted';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export async function loadSaveData(): Promise<SaveProgressData> {
  try {
    const db = await getDb();
    const raw = (await db.get(STORE_NAME, SAVE_KEY)) as SaveProgressData | undefined;
    if (!raw || typeof raw !== 'object') {
      const fresh = createDefaultSave();
      await saveProgressData(fresh);
      return fresh;
    }
    const defaults = createDefaultSave();
    const migratedStageOrder = Math.max(
      raw.highestStageOrderUnlocked ?? 1,
      ((raw.highestWorldUnlocked ?? 1) - 1) * 3 + 1
    );
    const unlockedCandies =
      Array.isArray(raw.unlockedCandies) && raw.unlockedCandies.length > 0
        ? raw.unlockedCandies
        : defaults.unlockedCandies;
    const equippedCandy =
      raw.equippedCandy && CANDIES[raw.equippedCandy] && unlockedCandies.includes(raw.equippedCandy)
        ? raw.equippedCandy
        : defaults.equippedCandy;
    const rawSec = raw.secondaryCandy ?? null;
    const validSecondary =
      rawSec &&
      CANDIES[rawSec] &&
      !CANDIES[rawSec].isUltimate &&
      unlockedCandies.includes(rawSec) &&
      rawSec !== equippedCandy
        ? rawSec
        : null;
    const merged: SaveProgressData = {
      ...defaults,
      ...raw,
      unlockedCandies,
      equippedCandy,
      secondaryCandy: validSecondary,
      highestStageOrderUnlocked: migratedStageOrder,
      stageStars: { ...defaults.stageStars, ...(raw.stageStars ?? {}) },
      stageBestScores: { ...defaults.stageBestScores, ...(raw.stageBestScores ?? {}) },
      stageDifficultyStars: { ...(defaults.stageDifficultyStars ?? {}), ...(raw.stageDifficultyStars ?? {}) },
      stageDifficultyBestScores: {
        ...(defaults.stageDifficultyBestScores ?? {}),
        ...(raw.stageDifficultyBestScores ?? {}),
      },
      unlockedSpecializations: Array.isArray(raw.unlockedSpecializations)
        ? raw.unlockedSpecializations
        : defaults.unlockedSpecializations,
      equippedSpecialization: raw.equippedSpecialization ?? defaults.equippedSpecialization,
      starMilestonesClaimed: {
        ...(defaults.starMilestonesClaimed ?? {}),
        ...(raw.starMilestonesClaimed ?? {}),
      },
      worldMasteryClaimed: {
        ...(defaults.worldMasteryClaimed ?? {}),
        ...(raw.worldMasteryClaimed ?? {}),
      },
      equippedFireMode: raw.equippedFireMode ?? defaults.equippedFireMode,
      unlockedFireModes:
        Array.isArray(raw.unlockedFireModes) && raw.unlockedFireModes.length > 0
          ? raw.unlockedFireModes
          : defaults.unlockedFireModes,
      achievementsUnlocked: { ...defaults.achievementsUnlocked, ...(raw.achievementsUnlocked ?? {}) },
      achievementsClaimed: {
        ...defaults.achievementsClaimed,
        ...(raw.achievementsClaimed ?? raw.achievementsUnlocked ?? {}),
      },
      achievementStats: { ...defaults.achievementStats, ...(raw.achievementStats ?? {}) },
      ownedBoosts: { ...defaults.ownedBoosts, ...(raw.ownedBoosts ?? {}) },
      onboardingCompleted:
        raw.onboardingCompleted ?? ((raw.achievementStats?.runsCompleted ?? 0) > 0),
      seenTips: { ...(defaults.seenTips ?? {}), ...(raw.seenTips ?? {}) },
      settings: {
        ...defaults.settings,
        ...(raw.settings ?? {}),
        heroControlMode: raw.settings?.heroControlMode ?? 'assisted',
      },
      lastWeeklyResetDate:
        raw.lastWeeklyResetDate ?? getWeekKey(raw.lastDailyResetDate || getTodayKey()),
    };
    return refreshDailyMissionsIfNeeded(merged);
  } catch (err) {
    logger.warn('Storage', 'IndexedDB unavailable, falling back to default save', err);
    return createDefaultSave();
  }
}

export async function saveProgressData(data: SaveProgressData): Promise<void> {
  try {
    const db = await getDb();
    await db.put(STORE_NAME, data, SAVE_KEY);
  } catch (err) {
    logger.warn('Storage', 'Failed to persist save to IndexedDB', err);
  }
}

export async function resetProgressData(): Promise<SaveProgressData> {
  const fresh = createDefaultSave();
  try {
    const db = await getDb();
    await db.clear(STORE_NAME);
    await db.put(STORE_NAME, fresh, SAVE_KEY);
  } catch (err) {
    logger.warn('Storage', 'Failed to clear IndexedDB during reset', err);
  }
  try {
    localStorage.removeItem(FLAG_MUTE);
  } catch {
    // ignore storage errors
  }
  return fresh;
}

export function getMuteFlag(): boolean {
  try {
    return localStorage.getItem(FLAG_MUTE) === '1';
  } catch {
    return false;
  }
}

export function setMuteFlag(muted: boolean): void {
  try {
    localStorage.setItem(FLAG_MUTE, muted ? '1' : '0');
  } catch {
    // ignore storage quota errors
  }
}
