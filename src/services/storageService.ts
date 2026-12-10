import type { LearningProgress, PracticeSession, WordigoAppState } from '../types/wordigo';

const STORAGE_KEY = 'wordigo_offline_state_v1';

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createDefaultState(): WordigoAppState {
  return {
    profile: {
      onboardingComplete: false,
      childAge: 7,
      childAvatar: 'kiko',
      explorerTitle: 'Star Explorer',
      mascotAccessory: 'teal-scarf',
      parentalConsentAccepted: true,
      speechRate: 0.9,
      hinglishSupport: true,
      soundEffects: true,
      micEnabled: true,
      voicePreset: 'aanya-warm',
      preferredVoiceURI: 'natural-indian',
    },
    progress: {
      totalStars: 0,
      xp: 0,
      streakDays: 1,
      lastPracticeDate: getTodayIsoDate(),
      lastDailyBonusClaimDate: '',
      completedLessonIds: [],
      masteredWordIds: [],
      unlockedAccessoryIds: ['teal-scarf'],
      unlockedBadgeIds: [],
      totalMinutesPracticed: 0,
      speakingSessionsCount: 0,
      listeningSessionsCount: 0,
      gamesWonCount: 0,
      dailyMissionProgress: 0,
      offlineCachedWorldIds: ['everyday-words', 'animals-nature', 'colors-shapes'],
    },
    sessions: [],
  };
}

const VALID_VOICE_IDS = new Set([
  'aanya-warm',
  'kiko-bright',
  'meera-gentle',
  'rohan-mentor',
  'kabir-story',
]);
const VALID_STYLE_IDS = new Set([
  'natural-indian',
  'playful-cheerful',
  'storyteller-warm',
  'slow-clear',
]);

export function loadLocalState(): WordigoAppState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<WordigoAppState>;
    const defaults = createDefaultState();
    const mergedProfile = { ...defaults.profile, ...(parsed.profile || {}) };
    if (!VALID_VOICE_IDS.has(mergedProfile.voicePreset)) {
      mergedProfile.voicePreset = 'aanya-warm';
    }
    if (!VALID_STYLE_IDS.has(mergedProfile.preferredVoiceURI)) {
      mergedProfile.preferredVoiceURI = 'natural-indian';
    }
    return {
      profile: mergedProfile,
      progress: {
        ...defaults.progress,
        ...(parsed.progress || {}),
        completedLessonIds: Array.isArray(parsed.progress?.completedLessonIds)
          ? parsed.progress.completedLessonIds
          : [],
        masteredWordIds: Array.isArray(parsed.progress?.masteredWordIds)
          ? parsed.progress.masteredWordIds
          : [],
        unlockedAccessoryIds: Array.isArray(parsed.progress?.unlockedAccessoryIds)
          ? Array.from(new Set(['teal-scarf', ...parsed.progress.unlockedAccessoryIds]))
          : ['teal-scarf'],
        unlockedBadgeIds: Array.isArray(parsed.progress?.unlockedBadgeIds)
          ? parsed.progress.unlockedBadgeIds
          : [],
        offlineCachedWorldIds: Array.isArray(parsed.progress?.offlineCachedWorldIds)
          ? parsed.progress.offlineCachedWorldIds
          : defaults.progress.offlineCachedWorldIds,
      },
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions.slice(0, 50) : [],
    };
  } catch {
    return createDefaultState();
  }
}

export function saveLocalState(state: WordigoAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or restricted
  }
}

export function clearLocalState(): WordigoAppState {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return createDefaultState();
}

export function computeEarnedBadges(progress: LearningProgress): string[] {
  const badges = new Set(progress.unlockedBadgeIds);

  if (progress.completedLessonIds.length >= 1 || progress.speakingSessionsCount >= 1) {
    badges.add('first-voice');
  }
  if (progress.masteredWordIds.length >= 8) {
    badges.add('word-collector-10');
  }
  if (progress.listeningSessionsCount >= 1) {
    badges.add('story-listener');
  }
  if (progress.gamesWonCount >= 3) {
    badges.add('game-champion');
  }
  if (progress.totalStars >= 20) {
    badges.add('star-explorer-20');
  }
  if (progress.completedLessonIds.length >= 3) {
    badges.add('world-traveler');
  }

  return Array.from(badges);
}

export function updateGentleStreak(progress: LearningProgress): {
  streakDays: number;
  lastPracticeDate: string;
  dailyMissionProgress: number;
} {
  const today = getTodayIsoDate();
  if (progress.lastPracticeDate === today) {
    return {
      streakDays: Math.max(1, progress.streakDays),
      lastPracticeDate: today,
      dailyMissionProgress: Math.min(3, progress.dailyMissionProgress + 1),
    };
  }

  const prevDate = new Date(progress.lastPracticeDate);
  const currDate = new Date(today);
  const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

  // Gentle streak: increments if consecutive, never shames or shows angry reset
  return {
    streakDays: diffDays === 1 ? progress.streakDays + 1 : Math.max(1, progress.streakDays),
    lastPracticeDate: today,
    dailyMissionProgress: 1,
  };
}

export function createSessionRecord(params: {
  type: PracticeSession['type'];
  worldId: string;
  title: string;
  starsEarned: number;
  accuracyScore: number;
  durationSeconds: number;
  usedVoice: boolean;
}): PracticeSession {
  return {
    id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ...params,
    timestamp: new Date().toISOString(),
  };
}
